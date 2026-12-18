import type { MessageSource } from '../client/mailbox.js'
import { epicPartsOf } from '../compat.js'
import { MESSAGE, PROTOCOL } from '../constants.js'
import { contextSchema, type ModuleContext } from '../context.js'
import { moduleMessageSchema, type ModuleMessage } from '../messages.js'
import type { SpaceMapNode } from '../space-map.js'
import type { z } from '../zod.js'

/**
 * 2.203.0. The frame the stand-in Kehikot (`fakeKehikot().frame`) puts a module's page in: the page bridge, without a
 * browser. A page's own `connect(id, events, { source: kehikot.frame.source })` (the protocol's client, `/client`)
 * listens to it as to its window's mailbox; the frame greets it (`kehikot.hello`) with the context the host composes,
 * sends `kehikot.context` whenever a scenario changes that context, and answers each `kehikot.request` the page posts
 * with what the stand-in answers (`kehikot.response`). So a page's logic that reads its context and asks through the
 * client is walked as in Kehikot, with every message held to this package's schemas on the way.
 *
 * What the host composes is its own: the project (`project`, `projectPath`, `projectId`) and, once a scenario stands
 * somewhere (`stand`), the space with its picked children, and `epic` and `parts` filled from it (`epicPartsOf`), a
 * part per child of the open top-level space with `picked` as the person ticked it. Everything else — the containers
 * and which are picked out, this container's filters, the selection, the passage, the theme — a scenario sets
 * (`setContext`), and `passage.set` and `selection.set` from the page change it as the canvas does.
 *
 * Not a browser: nothing is drawn, a page's DOM is not here, and the greeting carries no `answers` (a host before
 * 1.4.0 sent none either: a page asks and is answered or refused).
 */

/** The origin the frame's messages carry: a page's `connect` takes it, being told no origins of its own outside a browser. */
export const FAKE_FRAME_ORIGIN = 'http://127.0.0.1'

/** What the frame is answered with for one request: data, a refusal, or silence (the page's client then times out). */
export type FrameAnswer = { ok: true; data: unknown } | { ok: false; reason: string; error: string }

/** What a frame reads of its host: the project, the tree of spaces, and how to answer a request. */
export interface FrameHost {
  project: string
  projectId: string
  projectName: string
  node(path: readonly string[]): SpaceMapNode | null
  ask(method: string, params: Record<string, unknown>): FrameAnswer
}

type ContextInput = z.input<typeof contextSchema>

export class FakeFrame {
  /** Every message the page posted, read by this package's schema, in order. */
  readonly sent: ModuleMessage[] = []
  /** What the page posted that is not a message of the protocol: its words, for a scenario to fail on. */
  readonly unread: string[] = []
  /** Every context the page was told, the greeting's first. */
  readonly told: ModuleContext[] = []
  /** Whether the page was greeted. */
  greeted = false
  private patch: Partial<ContextInput> = {}
  private standing: { space: string[]; picked: string[] } | null = null
  private readonly listeners = new Set<(event: MessageEvent) => void>()
  private readonly backlog: MessageEvent[] = []
  /** The host's window as the page's client sees it: what it posts to. */
  readonly window = { postMessage: (message: unknown) => void this.heard(message) }
  /** What the page listens to: hand it to `connect` as `source`. Replays what came before, as the page's mailbox does. */
  readonly source: MessageSource = {
    addEventListener: (_type, listener) => {
      for (const event of this.backlog) listener(event)
      this.listeners.add(listener)
    },
    removeEventListener: (_type, listener) => void this.listeners.delete(listener),
    forget: () => void (this.backlog.length = 0),
  }

  constructor(private readonly host: FrameHost) {}

  /* ---------------------------------------------------------------- what a scenario sets */

  /**
   * The person stands in `space` (`[]`: no space open), with `picked` of its children ticked. One picked child is never
   * sent as picked: the host stands in that child instead, as Kehikot does. Throws for a space the tree does not hold.
   */
  stand(space: readonly string[], picked: readonly string[] = []): void {
    if (space.length && !this.host.node(space)) throw new Error(`there is no space ${space.join('/')} to stand in`)
    const children = space.length ? this.host.node(space)!.children : []
    for (const child of picked) if (!children.some((one) => one.id === child)) throw new Error(`${child} is not a child of ${space.join('/') || 'Root'}`)
    this.standing = !space.length ? null : picked.length === 1 ? { space: [...space, picked[0]!], picked: [] } : { space: [...space], picked: [...picked] }
    this.changed()
  }

  /** Set fields of the context the page is told (`contextSchema`): containers, filters, selection, theme… Told at once when greeted. */
  setContext(patch: Partial<ContextInput>): void {
    this.patch = { ...this.patch, ...patch }
    this.changed()
  }

  /** The context the page is told now, as the host composes it. */
  context(): ModuleContext {
    const ids = this.standing?.space ?? []
    const space = ids.length ? { id: ids.at(-1)!, path: ids.map((id, n) => ({ id, name: this.host.node(ids.slice(0, n + 1))?.name ?? id })), picked: this.standing!.picked } : null
    const { epic, parts } = epicPartsOf(space)
    const rows = epic ? (this.host.node([epic])?.children ?? []).map((one) => ({ id: one.id, heading: one.name, picked: parts.includes(one.id) })) : []
    return contextSchema.parse({ project: this.host.projectName, projectPath: this.host.project, projectId: this.host.projectId, epic, parts: rows, space, ...this.patch })
  }

  /** Greet the page (`kehikot.hello`) with the context, and `state` when the host keeps one for it. */
  greet(state: string | null = null): void {
    const context = this.context()
    this.greeted = true
    this.told.push(context)
    this.post({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 'fake-kehikot-session', context, state })
  }

  /** Whether the page answered the greeting (`kehikot.ready`). */
  get ready(): boolean {
    return this.sent.some((one) => one.type === MESSAGE.READY)
  }

  /** The page's messages of one type, in order (`kehikot.filters`, `kehikot.header`, …). */
  sentOf<T extends ModuleMessage['type']>(type: T): Extract<ModuleMessage, { type: T }>[] {
    return this.sent.filter((one): one is Extract<ModuleMessage, { type: T }> => one.type === type)
  }

  /* ---------------------------------------------------------------- the bridge */

  private changed(): void {
    if (!this.greeted) return
    const context = this.context()
    this.told.push(context)
    this.post({ type: MESSAGE.CONTEXT, protocol: PROTOCOL, ...context })
  }

  /** Posted as a window posts: delivered after this turn, from the host's window, at `FAKE_FRAME_ORIGIN`. */
  private post(data: unknown): void {
    const event = { data, origin: FAKE_FRAME_ORIGIN, source: this.window } as unknown as MessageEvent
    queueMicrotask(() => {
      this.backlog.push(event)
      for (const listener of [...this.listeners]) listener(event)
    })
  }

  private heard(raw: unknown): void {
    const read = moduleMessageSchema.safeParse(raw)
    if (!read.success) return void this.unread.push(`${String((raw as { type?: unknown } | null)?.type ?? 'a message')}: ${read.error.issues[0]?.path.join('.') || 'body'} — ${read.error.issues[0]?.message ?? 'malformed'}`)
    const message = read.data
    this.sent.push(message)
    if (message.type !== MESSAGE.REQUEST) return
    const said = this.host.ask(message.method, message.params)
    if (!said.ok && said.reason === 'silent') return
    this.post(said.ok ? { type: MESSAGE.RESPONSE, id: message.id, ok: true, data: said.data } : { type: MESSAGE.RESPONSE, id: message.id, ok: false, reason: said.reason, error: said.error })
  }
}
