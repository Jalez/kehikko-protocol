import { randomBytes } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, join } from 'node:path'

import { MESSAGE_TOOL_NAMES, PLACE_TOKEN_ARG, placeTokenIn } from '../agent-messages.js'
import { AGENT_DELIVERY, AGENT_TASKS, HOST_CALLER, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, agentTaskStartResult, serviceDescriptor, tasksReportParams } from '../services.js'
import { HOST_ENV } from '../serve/host-door.js'
import { forgetMessageHosts } from '../serve/messages.js'
import { IDLE_QUIET_MS, IDLE_SETTLE_MS, clockAsks, fakeHost, type AgentConformanceOptions, type AgentProgramRun, type ConformanceCheck, type FakeHost, type StandInProgram } from './agent.js'

/**
 * 2.201.0. One scenario's bench for `agent-conformance.feature`: a stand-in host of its own, the only host the module
 * can reach while it stands, and what the scenario's Given and When steps did on it. The steps act through its
 * methods; a Then judges what they left (`agent-checks.ts`). Nothing here is shared between scenarios but the
 * module's own options (its door, its project, its stand-in program).
 */

export interface ToolDef {
  name: string
  inputSchema?: { properties?: Record<string, unknown> }
}

export interface ToolText {
  text: string
  isError: boolean
}

export interface Reply {
  status: number
  body: unknown
}

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

const real = (path: string) => {
  try {
    return realpathSync.native(path)
  } catch {
    return path
  }
}

/** A folder that is no good, by what the feature calls it, made beside the worktree `folder` (`BAD_FOLDERS`). */
function badFolder(what: string, folder: string, project: string, made: string[]): unknown {
  const beside = (suffix: string) => {
    const path = `${folder}-${suffix}`
    made.push(path)
    return path
  }
  switch (what) {
    case 'one that is not absolute':
      return 'worktrees/a'
    case 'one with ..':
      return `${folder}/../${basename(folder)}`
    case 'the project itself':
      return project
    case 'a folder that is nobody’s': {
      const scratch = mkdtempSync(join(tmpdir(), 'kehikot-conformance-'))
      made.push(scratch)
      return scratch
    }
    case 'a folder of the project with no .git of its own': {
      const empty = beside('empty')
      mkdirSync(empty)
      return empty
    }
    case 'one whose .git names a worktree that does not name it back': {
      const forged = beside('forged')
      mkdirSync(forged)
      copyFileSync(join(folder, '.git'), join(forged, '.git'))
      return forged
    }
    case 'a file':
      return join(folder, '.git')
    case 'a link to a worktree': {
      const link = beside('link')
      symlinkSync(folder, link)
      return link
    }
    case 'one that is not there':
      return `${folder}-gone`
    case 'something else than a folder':
      return 5
    case 'an empty one':
      return ''
    default:
      throw new Error(`"${what}" is not a folder the conformance knows (BAD_FOLDERS)`)
  }
}

export class AgentBench {
  readonly checks: ConformanceCheck[] = []
  private readonly undo: (() => unknown)[] = []
  tools: ToolDef[] | null = null
  answer: ToolText | null = null
  knocked: Reply | null | undefined = undefined
  adopted: { said: string; conversation: string } | null = null
  key: string | null = null
  token: string | null = null
  started: (Reply & { took: number }) | null = null
  session: string | null = null
  report: Record<string, unknown> | undefined = undefined
  worktree: { folder: string; branch: string; where: 'inside' | 'beside'; remove(): Promise<void> | void } | null = null
  conversation: string | null = null
  runsBefore = 0
  resumed: { ok: true } | { ok: false; why: string } | null = null
  clockAsks: number | null = null
  /** Which runs of the stand-in program a scenario reads: where they ran (`tasks.folder`) or whether they only read (`tasks.prepare`). */
  measure: 'folder' | 'reading' = 'folder'

  private constructor(
    readonly options: AgentConformanceOptions,
    readonly host: FakeHost,
  ) {}

  /** A stand-in host for one scenario; `KEHIKOT_HOST`, `KEHIKOT_ORIGINS` and `KEHIKOT_ORIGIN` name it until `close`. */
  static async open(options: AgentConformanceOptions): Promise<AgentBench> {
    const host = await fakeHost(options.door)
    const bench = new AgentBench(options, host)
    const had = { KEHIKOT_ORIGINS: process.env.KEHIKOT_ORIGINS, KEHIKOT_ORIGIN: process.env.KEHIKOT_ORIGIN, [HOST_ENV]: process.env[HOST_ENV] }
    for (const name of Object.keys(had)) process.env[name] = host.origin
    forgetMessageHosts()
    bench.undo.push(async () => {
      for (const [name, value] of Object.entries(had)) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
      }
      forgetMessageHosts()
      await host.close()
    })
    return bench
  }

  /** Put back everything the scenario made, the newest first. */
  async close(): Promise<void> {
    let failed: unknown = null
    for (const one of this.undo.splice(0).reverse()) {
      try {
        await one()
      } catch (error) {
        failed ??= error
      }
    }
    if (failed) throw failed
  }

  get manifest(): AgentConformanceOptions['manifest'] {
    return this.options.manifest
  }

  get delivery() {
    return serviceDescriptor(AGENT_DELIVERY, this.manifest.services?.[AGENT_DELIVERY])
  }

  get tasksService() {
    return serviceDescriptor(AGENT_TASKS, this.manifest.services?.[AGENT_TASKS])
  }

  get messages(): boolean {
    return (this.manifest.declares?.uses ?? []).includes('agents:message')
  }

  private async rpc(token: string | null, method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const query = new URLSearchParams(token ? { 'kehikot-place': token } : {})
    const said = await this.options.door('POST', '/mcp', query, { jsonrpc: '2.0', id: 1, method, params })
    return (said?.body as { result?: unknown } | undefined)?.result
  }

  /** `tools/list`, as a caller with `token` on the door's URL (or none). */
  async list(token: string | null): Promise<ToolDef[]> {
    const result = (await this.rpc(token, 'tools/list')) as { tools?: unknown } | undefined
    this.tools = Array.isArray(result?.tools) ? (result.tools as ToolDef[]) : []
    return this.tools
  }

  /** `tools/call`; what it answered is `answer`. */
  async call(token: string | null, name: string, args: Record<string, unknown>): Promise<ToolText> {
    const result = (await this.rpc(token, 'tools/call', { name, arguments: args })) as { content?: { text?: string }[]; isError?: boolean } | undefined
    this.answer = { text: result?.content?.map((one) => one.text ?? '').join('\n') ?? '', isError: result?.isError === true }
    return this.answer
  }

  async knock(): Promise<void> {
    const delivery = this.delivery
    this.knocked = delivery ? await this.options.door('POST', delivery.deliver, new URLSearchParams(), { project: this.options.project }).catch(() => null) : null
  }

  /** A person places a conversation the module did not launch: what it was told, and the key in it. */
  async adopt(): Promise<void> {
    this.adopted = await this.options.adopt(this.host)
    this.key = placeTokenIn(this.adopted.said)
  }

  /** A conversation placed, with a key: a Given for what a placed conversation does. */
  async placed(): Promise<void> {
    await this.adopt()
    if (!this.key) throw new Error(`the adopt answer gave no “Kehikot key for this conversation: …” line: ${JSON.stringify(this.adopted?.said.slice(0, 200))}`)
  }

  async launch(): Promise<void> {
    if (!this.options.launched) throw new Error('the test gives no conversation the module launched (`launched`)')
    this.token = (await this.options.launched(this.host)).token
  }

  get tasks(): NonNullable<AgentConformanceOptions['tasks']> {
    if (!this.options.tasks) throw new Error(`${this.manifest.id} provides agent.tasks and the test gives no \`tasks\` ({ start, program })`)
    return this.options.tasks
  }

  /** The stand-in for the module's program, behaving as said, until the scenario ends. */
  async program(behaviour: StandInProgram): Promise<void> {
    this.undo.push(await this.tasks.program(behaviour))
  }

  vouched(): Record<string, string> {
    return { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: this.host.mintPass() }
  }

  /** A start, as a request from the host reaches the module, with what it took to answer. */
  async start(more: Record<string, unknown> = {}, vouched = true): Promise<void> {
    const headers = vouched ? this.vouched() : { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') }
    const body = { project: this.options.project, brief: 'conformance: a task for Kehikot', place: null, title: 'Conformance task', ...more }
    this.runsBefore = (await this.runs()).length
    const began = Date.now()
    const got = await this.tasks.start(body, headers).catch((error: unknown) => ({ status: 0, body: String(error) }))
    this.started = { ...got, took: Date.now() - began }
    const read = agentTaskStartResult.safeParse(got.body)
    this.session = read.success && read.data.outcome === 'started' ? read.data.session : null
  }

  /** The `tasks.report` about the session the last start named, once it reached the host. */
  async reported(): Promise<Record<string, unknown> | undefined> {
    if (!this.session) return undefined
    const until = Date.now() + (this.options.reportWithinMs ?? 15_000)
    for (;;) {
      this.report = this.host.asked.find((one) => one.module === this.manifest.id && one.method === 'tasks.report' && one.params.session === this.session)?.params
      if (this.report || Date.now() >= until) return this.report
      await pause(100)
    }
  }

  /** A conversation a task started: its id from the report, or a Given that cannot hold. */
  async startedConversation(more: Record<string, unknown> = {}): Promise<void> {
    await this.start(more)
    const report = tasksReportParams.safeParse(await this.reported())
    if (!report.success || !report.data.conversation) throw new Error(`no tasks.report started with a conversation came for the start: ${JSON.stringify(this.started?.body).slice(0, 200)}`)
    this.conversation = report.data.conversation
  }

  /** Every run of the stand-in program so far: by the folder test, or by the reading test. */
  async runs(): Promise<(AgentProgramRun | boolean)[]> {
    const tasks = this.options.tasks
    if (tasks?.prepare && (this.measure === 'reading' || !tasks.folder)) return [...(await tasks.prepare.held())]
    if (tasks?.folder) return (await tasks.folder.ran()).map((one) => ({ ...one, cwd: real(one.cwd) }))
    return []
  }

  /** The run after the first `count`, once there is one, or undefined after a while. */
  async next(count: number): Promise<AgentProgramRun | boolean | undefined> {
    const until = Date.now() + (this.options.reportWithinMs ?? 15_000)
    while ((await this.runs()).length <= count && Date.now() < until) await pause(50)
    return (await this.runs()).at(count)
  }

  /** Whether a run came since the last start, after a moment for one to come. */
  async ranSince(): Promise<(AgentProgramRun | boolean)[]> {
    await pause(400)
    return (await this.runs()).slice(this.runsBefore)
  }

  async addWorktree(where: 'inside' | 'beside'): Promise<void> {
    if (!this.tasks.folder) throw new Error(`the test gives no \`tasks.folder\` ({ worktree, ran, resume })`)
    const made = await this.tasks.folder.worktree(where)
    this.worktree = { ...made, folder: real(made.folder), where }
    this.undo.push(() => made.remove())
  }

  /** A start in a folder that is no good, by what the feature calls it. */
  async startInBadFolder(what: string): Promise<void> {
    if (!this.worktree) throw new Error('no worktree: a Given makes one first')
    const made: string[] = []
    this.undo.push(() => made.forEach((one) => rmSync(one, { recursive: true, force: true })))
    await this.start({ folder: badFolder(what, this.worktree.folder, this.options.project, made) })
  }

  async removeWorktree(): Promise<void> {
    await this.worktree?.remove()
  }

  emptyWorktree(): void {
    if (this.worktree) mkdirSync(this.worktree.folder, { recursive: true })
    this.undo.push(() => this.worktree && rmSync(this.worktree.folder, { recursive: true, force: true }))
  }

  /** The person opens the conversation again: the module runs its program for it, or says why not. */
  async resume(): Promise<void> {
    if (!this.conversation) throw new Error('no conversation a task started: a Given starts one first')
    const by = this.measure === 'reading' ? this.options.tasks?.prepare : this.options.tasks?.folder
    if (!by) throw new Error('the test gives no way to resume a conversation (`tasks.folder` or `tasks.prepare`)')
    this.runsBefore = (await this.runs()).length
    this.resumed = await by.resume(this.conversation).catch((error: unknown) => ({ ok: false as const, why: String(error) }))
  }

  /** Whether `run` saw git bounded at the worktree's parent. */
  bounded(run: AgentProgramRun | boolean | undefined): boolean {
    if (!this.worktree || typeof run !== 'object') return false
    return (run.ceiling ?? '').split(delimiter).map(real).includes(dirname(this.worktree.folder))
  }

  /** Bring the module to its normal running state with one idle session (`idle`), until the scenario ends. */
  async idle(): Promise<void> {
    if (!this.options.idle) throw new Error('the test gives no `idle`: it cannot bring the module to its normal running state')
    this.undo.push(await this.options.idle(this.host))
  }

  /**
   * Watch the host once the module's first looks have passed: quiet for longer than the delivery loop's five seconds
   * (`IDLE_QUIET_MS`, at most `IDLE_SETTLE_MS`), then `windowMs` more, counting the asks about a session it had
   * already asked about (`clockAsks`).
   */
  async watchIdle(windowMs: number): Promise<void> {
    const reads = () => this.host.asked.filter((one) => one.module === this.manifest.id && one.method === 'messages.read').length
    let last = reads()
    let quietSince = Date.now()
    const steadyBy = Date.now() + IDLE_SETTLE_MS
    while (Date.now() < steadyBy) {
      await pause(250)
      const now = reads()
      if (now !== last) {
        last = now
        quietSince = Date.now()
      } else if (Date.now() - quietSince >= IDLE_QUIET_MS) break
    }
    const first = this.host.asked.length
    await pause(windowMs)
    this.clockAsks = clockAsks(this.host.asked, first, this.manifest.id)
  }

  async send(token: string | null, key: unknown): Promise<void> {
    await this.call(token, 'send_message', { body: 'conformance', ...(key === undefined ? {} : { [PLACE_TOKEN_ARG]: key }) })
  }

  messageToolsListed(): boolean {
    const names = new Set((this.tools ?? []).map((tool) => tool.name))
    return MESSAGE_TOOL_NAMES.every((name) => names.has(name))
  }
}
