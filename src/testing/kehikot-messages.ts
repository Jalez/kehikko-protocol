import { randomBytes } from 'node:crypto'

import { messageNotifyParams, messageSendResult, messageWithdrawParams, messageWithdrawResult, type MessageSendResult } from '../agent-messages.js'
import type { ServerAskRefusal } from '../server-ask.js'
import { SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, HOST_CALLER, WORK_QUEUE, restartReleaseParams, restartReleaseResult, serviceDescriptor, workHoldResult } from '../services.js'
import { FakeHeld } from './kehikot-held.js'

/**
 * 2.204.0, split out of `kehikot.ts`. The modules the stand-in Kehikot (`fakeKehikot`) knows, the passes it mints for
 * the calls it makes of them, and what goes between it and their servers besides questions: a module's notices to a
 * session (`messages.notify`, `messages.withdraw`) and an app restart a work queue holds (`holdRestart`,
 * `restart.release`). Each answer is held to the method's schema in this package. Node-only.
 */

/** A module the stand-in knows: its id and what its manifest declares; a served manifest is one. `origin`: where it serves, when it does. */
export interface FakeModule {
  id: string
  name?: string
  declares?: { uses?: readonly string[] } | null
  services?: Record<string, unknown> | null
  origin?: string | null
}

/** A module's notice to a session (`messages.notify`): `handed` once the session was handed it, `withdrawn` once taken back. */
export interface FakeNotice {
  id: number
  module: string
  token: string
  body: string
  kind: 'note' | 'report' | null
  key: string | null
  handed: boolean
  withdrawn: boolean
}

/** What the stand-in answers one question with: the data, or a refusal as the host words it. */
export type Answer = { ok: true; data: unknown } | { ok: false; reason: 'unknown-module' | 'unknown-method' | 'failed' | 'silent'; error: string; refused?: ServerAskRefusal }

export const ok = (data: unknown): Answer => ({ ok: true, data })
export const failed = (error: string, refused?: ServerAskRefusal): Answer => ({ ok: false, reason: 'failed', error, ...(refused ? { refused } : {}) })

const SAYS = {
  noSession: 'Kehikot holds no session behind that token.',
  noRestart: 'Kehikot holds no restart under that token.',
} as const

export class FakeMessages extends FakeHeld {
  readonly modules = new Map<string, FakeModule>()
  /** Every module's notice to a session, in order. */
  readonly notices: FakeNotice[] = []
  /** The restart a work queue holds now (`holdRestart`), and every release it was sent. */
  restart: { token: string; module: string; reason: 'app-update' | 'app-restart'; label: string } | null = null
  readonly released: { token: string; go: boolean; outcome: string }[] = []
  protected readonly passes = new Set<string>()

  constructor(project: string, projectId: string, projectName: string, modules: readonly FakeModule[]) {
    super(project, projectId, projectName)
    for (const one of modules) this.modules.set(one.id, { ...one })
  }

  /** The session behind `token` is handed what it was sent (it came to its prompt): its notices can no longer be taken back. */
  hand(token: string): FakeNotice[] {
    const handed = this.notices.filter((one) => one.token === token && !one.withdrawn && !one.handed)
    for (const one of handed) one.handed = true
    return handed
  }

  /** The notices the session behind `token` has, or will be handed: those not taken back. */
  toldTo(token: string): FakeNotice[] {
    return this.notices.filter((one) => one.token === token && !one.withdrawn)
  }

  /** A pass this host vouches for once (`HOST_PASS_PATH`), as Kehikot mints one for each call it makes of a module. */
  mintPass(): string {
    const pass = randomBytes(24).toString('base64url')
    this.passes.add(pass)
    return pass
  }

  /**
   * Kehikot asks the work queue to hold an app restart behind its runs (`work.queue`'s `hold`, as the host's "Restart to
   * update" does): the first module by id whose served manifest says it holds, at its `origin`. Held, it waits for
   * `restart.release`; `restart` says what is held.
   */
  async holdRestart(why: { reason?: 'app-update' | 'app-restart'; label?: string } = {}): Promise<{ held: boolean; ahead: number; why: string }> {
    const provider = [...this.modules.values()]
      .flatMap((one) => {
        const hold = serviceDescriptor(WORK_QUEUE, one.services?.[WORK_QUEUE])?.hold
        return hold && one.origin ? [{ module: one.id, hold, origin: one.origin }] : []
      })
      .sort((a, b) => (a.module < b.module ? -1 : 1))[0]
    if (!provider) return { held: false, ahead: 0, why: 'No module that holds restarts serves here.' }
    const token = randomBytes(18).toString('base64url')
    const reason = why.reason ?? 'app-update'
    const label = why.label ?? 'Restart Kehikot to update'
    const response = await fetch(`${new URL(provider.origin).origin}${provider.hold}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: this.mintPass() },
      body: JSON.stringify({ token, reason, label }),
    })
    const got = workHoldResult.safeParse(await response.json().catch(() => null))
    if (!response.ok || !got.success) return { held: false, ahead: 0, why: `${provider.module} did not hold it (HTTP ${response.status}).` }
    if (got.data.held) this.restart = { token, module: provider.module, reason, label }
    return got.data
  }

  /** `messages.notify`: to the one session the token names, once per key. */
  protected notify(module: string, raw: Record<string, unknown>): Answer {
    const asked = messageNotifyParams.safeParse(raw)
    if (!asked.success) return failed(`messages.notify: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.`)
    const { token, body, kind, key } = asked.data
    if (!this.placed.has(token)) return failed(SAYS.noSession, 'project')
    const again = key ? this.notices.find((one) => one.module === module && one.token === token && one.key === key) : undefined
    if (again) return ok(messageSendResult.parse({ outcome: 'sent', id: again.id, repeated: true }) satisfies MessageSendResult)
    const id = this.notices.length + 1
    this.notices.push({ id, module, token, body, kind: kind ?? null, key: key ?? null, handed: false, withdrawn: false })
    return ok(messageSendResult.parse({ outcome: 'sent', id }))
  }

  /** `messages.withdraw`: the module's own notices to that session, only while it was not handed them. */
  protected withdraw(module: string, raw: Record<string, unknown>): Answer {
    const asked = messageWithdrawParams.safeParse(raw)
    if (!asked.success) return failed(`messages.withdraw: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.`)
    const { token, ids } = asked.data
    if (!this.placed.has(token)) return failed(SAYS.noSession, 'project')
    const withdrawn: number[] = []
    for (const id of new Set(ids)) {
      const one = this.notices.find((notice) => notice.id === id && notice.module === module && notice.token === token)
      if (!one || one.handed) continue
      one.withdrawn = true
      withdrawn.push(id)
    }
    return ok(messageWithdrawResult.parse({ withdrawn }))
  }

  /** `restart.release`: only the module holding the restart, with its token. */
  protected release(module: string, raw: Record<string, unknown>): Answer {
    const asked = restartReleaseParams.safeParse(raw)
    if (!asked.success) return failed('restart.release takes { token, go }.')
    const held = this.restart
    const known = held !== null && held.module === module && held.token === asked.data.token
    const outcome = !known ? 'unknown' : asked.data.go ? 'restarting' : 'cancelled'
    if (known) this.restart = null
    this.released.push({ token: asked.data.token, go: asked.data.go, outcome })
    return ok(restartReleaseResult.parse({ outcome, why: known ? '' : SAYS.noRestart }))
  }
}
