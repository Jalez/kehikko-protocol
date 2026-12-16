import {
  CONTENT_HOST,
  CONTENT_MESSAGES,
  CONTENT_STEPS,
  CONTENT_STEP_RECORD,
  CONTENT_STEP_STATUS,
  contentStamp,
  type ContentChange,
} from './content.js'
import { CONTENT_SPACES } from './space-map.js'
import { trackerChangedAt } from './tracker.js'
import { z } from './zod.js'

/**
 * 2.146.0. News: re-read on a push, never on a timer (Jalez/kehikko#548). Design notes: docs/content.md#news.
 *
 * The host already pushes every module one stream of news, over the connection that carries its context: a topic
 * and when it last moved, never the data. A topic is a `context.content` source — the host's own (`CONTENT_HOST`,
 * `CONTENT_MESSAGES`, `CONTENT_SPACES`, `CONTENT_STEPS`, `CONTENT_STEP_STATUS`, `CONTENT_STEP_RECORD`) or a module's
 * id for what that module said changed (`content.changed`) — or `NEWS_TRACKER`, the tracker reading
 * (`context.tracker.at`). A module subscribes with `reacts: ['content']` (and `'tracker'`), keeps the print of the
 * topics it shows (`newsStamp`), and re-reads only when that print moved: `NewsReader` (or `useNews` from
 * `kehikot-module-protocol/client/react`) does it at most once per burst, and not while the page is hidden.
 */

/** The topic of the tracker reading: `context.tracker.at`, not a `context.content` source. */
export const NEWS_TRACKER = 'tracker'

/* 2.179.0. Topics of the host's that are not `context.content` sources: a module's server follows them on
   `/host/news` (`followNews`, `kehikot-module-protocol/serve`), the host's page on `/host/watch`. */
/** A project's Inbox record: a module's list taken, a line kept, a person's seen, dismiss or forget. */
export const NEWS_INBOX = 'inbox'
/** A project's notice board: a notice posted, kept, declined or ended. */
export const NEWS_NOTICES = 'notices'
/** The person's list of projects (not one project's): a project added, found again where it moved, or removed. */
export const NEWS_PROJECTS = 'projects'
/** What is registered on this host (not one project's): a module registered, installed, updated, uninstalled, or one that answered and no longer does. */
export const NEWS_REGISTRY = 'registry'
/** A project's parent spaces: runs started or ended, the queue, the budget, a space switched on or off. */
export const NEWS_ORCHESTRATION = 'orchestration'
/**
 * The other way round: a module tells the HOST that the place or facts of one of its agent sessions moved
 * (`content.changed` with `topic: NEWS_FACTS` and the session's `token`), so the host re-reads that session's
 * place and facts once instead of asking every session on a clock. Not a topic a module follows.
 */
export const NEWS_FACTS = 'facts'

/** Topics that hold for every project of the host at once: `followNews` and `/host/news` follow them with no project. */
export const NEWS_GLOBAL_TOPICS: readonly string[] = [NEWS_PROJECTS, NEWS_REGISTRY]

/**
 * The topic that moves whenever what a method answers may have changed. A module that asks one of these again on a
 * timer polls for news it is already pushed; `check:polling` fails it.
 */
export const NEWS_FOR_METHOD: Readonly<Record<string, string>> = {
  'messages.mine': CONTENT_MESSAGES,
  'spaces.tree': CONTENT_SPACES,
  'spaces.links': CONTENT_SPACES,
  'spaces.states': CONTENT_SPACES,
  /* 2.161.0: the runs spaces started, at work and waiting. */
  'spaces.runs': CONTENT_SPACES,
  'steps.list': CONTENT_STEPS,
  'steps.status': CONTENT_STEP_STATUS,
  'record.read': CONTENT_STEP_RECORD,
  'epics.list': CONTENT_HOST,
  'epic.get': CONTENT_HOST,
  'tracker.get': NEWS_TRACKER,
  /* 2.179.0 */
  'projects.mine': NEWS_PROJECTS,
  'inbox.read': NEWS_INBOX,
  'inbox.log': NEWS_INBOX,
  'inbox.adoption': NEWS_INBOX,
  'inbox.notices': NEWS_NOTICES,
  'notices.read': NEWS_NOTICES,
}

/**
 * 2.179.0. Topics with no method of their own above, and the methods whose grant holds them: a module may follow a
 * topic on `/host/news` when it may ask one of the methods of that topic (`NEWS_FOR_METHOD`, or these). An empty list
 * is a topic any registered module may follow: `registry` says only that what is registered moved.
 */
export const NEWS_ALSO_HELD_BY: Readonly<Record<string, readonly string[]>> = {
  [NEWS_ORCHESTRATION]: ['spaces.runs', 'spaces.states'],
  [NEWS_REGISTRY]: [],
}

/** Every topic a module's server may follow on `/host/news`. */
export const NEWS_TOPICS: readonly string[] = [...new Set([...Object.values(NEWS_FOR_METHOD), ...Object.keys(NEWS_ALSO_HELD_BY)])].sort()

/**
 * The methods whose grant lets a module follow `topic`: `[]` for one any registered module may follow, null for a topic
 * that is not followed on `/host/news`. Pure; the host judges each with `hold` against what the module declares.
 */
export function newsTopicMethods(topic: string): readonly string[] | null {
  if (!NEWS_TOPICS.includes(topic)) return null
  return [...Object.entries(NEWS_FOR_METHOD).filter(([, of]) => of === topic).map(([method]) => method), ...(NEWS_ALSO_HELD_BY[topic] ?? [])]
}

/* ---- 2.179.0. `/host/news`: the change feed for a module's server. ---- */

/** The host's route: `GET /host/news?module=&pass=&topics=a,b&project=<folder>`, a `text/event-stream`. */
export const NEWS_PATH = '/host/news'
/** The first host version that serves `NEWS_PATH`; `followNews` reads an older one on its fallback clock. */
export const NEWS_SINCE = '2.179.0'
/** How often the host writes a `: beat` comment on a quiet feed; a follower that hears nothing for twice this reconnects. */
export const NEWS_BEAT_MS = 25_000
/** At most this many topics on one feed. */
export const NEWS_MOST_TOPICS = 16

/**
 * One topic's revision: `<boot>.<n>`. `boot` is new each time the host starts, `n` counts the topic's moves since. Two
 * revisions are only ever compared for equality; a different one (a new boot included) means "read it again".
 */
export const newsRevision = z.string().regex(/^[A-Za-z0-9_-]{1,32}\.\d{1,12}$/)

/** A host-wide count of moves since `boot`: each `moved` carries its own, and the one before it on the same feed. */
export const newsSeq = z.number().int().min(0)

/**
 * `event: hello`: sent once on connect. `seq` is the host's count now. `topics` is the current revision of every topic
 * asked for. `replayed: true` when the feed was opened with `since` and `boot` of this boot and every move after `since`
 * was still kept (`NEWS_KEPT`): those follow as `moved` events right after, and nothing else needs reading. `false`:
 * read every topic once (a new boot, or the gap was longer than the host keeps).
 */
export const newsHelloSchema = z.object({
  boot: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
  seq: newsSeq,
  topics: z.record(z.string(), newsRevision),
  replayed: z.boolean().optional(),
})
export type NewsHello = z.infer<typeof newsHelloSchema>

/**
 * `event: moved`: one topic moved (bursts gathered over `NEWS_COALESCE_MS`), with the epic when the host can tell which.
 * `seq` is this move's; `after` is the `seq` of the event this feed was sent before it (the hello's for the first), so a
 * follower that sees an `after` other than the last `seq` it heard knows it missed one, and reconnects with `since`.
 */
export const newsMovedSchema = z.object({
  topic: z.string().min(1).max(200),
  rev: newsRevision,
  epic: z.string().max(200).nullable().optional(),
  seq: newsSeq,
  after: newsSeq,
})
export type NewsMoved = z.infer<typeof newsMovedSchema>

/**
 * How many moves the host keeps, in memory only, to replay to a feed that reconnects with `since`. Past it, the
 * follower reads every topic once. Nothing is written: a host restart starts a new `boot` with nothing kept.
 */
export const NEWS_KEPT = 512

/** One SSE message as written: `event: <kind>\ndata: <json>\n\n`. The host's writer and tests share it. */
export function newsEvent(kind: 'hello' | 'moved', data: NewsHello | NewsMoved): string {
  return `event: ${kind}\ndata: ${JSON.stringify(data)}\n\n`
}

/** The topics of a `topics=` parameter: split on commas, trimmed, deduplicated, empties dropped. Pure. */
export function newsTopicsOf(said: string | null | undefined): string[] {
  return [...new Set((said ?? '').split(',').map((one) => one.trim()).filter(Boolean))]
}

/** How long a burst of news is gathered into one re-read. */
export const NEWS_COALESCE_MS = 50

/**
 * A string that moves when, and only when, one of `topics` moved: `contentStamp` over the content sources, and the
 * tracker reading's last change (`trackerChangedAt`, 2.182.0: `changedAt`, else `at`) when `NEWS_TRACKER` is among
 * them. `epic` as `contentStamp` takes it.
 */
export function newsStamp(
  context: { content?: readonly ContentChange[]; tracker?: { at?: string | null; changedAt?: string | null } } | null | undefined,
  about: { topics: readonly string[]; epic?: string | null },
): string {
  const sources = about.topics.filter((topic) => topic !== NEWS_TRACKER)
  const content = contentStamp(context?.content, { sources, epic: about.epic })
  if (!about.topics.includes(NEWS_TRACKER)) return content
  return `${content}\n${NEWS_TRACKER} ${trackerChangedAt(context?.tracker) ?? '-'}`
}

/**
 * 2.179.0. How often a reader of news reads again anyway, news or not: push is never the only way something is learned.
 * A move that fell between a dropped stream and its reconnect, or a writer that forgot to say so, is read within this.
 */
export const NEWS_SAFETY_MS = 3 * 60_000

/**
 * Re-reads on news, and only on news. `saw(stamp, visible)` with every context: a stamp other than the one last read
 * starts one read `NEWS_COALESCE_MS` later, whatever else arrives meanwhile; a hidden page reads when it is shown
 * again, once, and only if the stamp moved while it was hidden. The first stamp it sees is taken as read: the module
 * does its own first read. Framework-free; `useNews` is the React form.
 */
export class NewsReader {
  #read: string | null = null
  #seen: string | null = null
  #visible = true
  #timer: ReturnType<typeof setTimeout> | null = null
  #safety: ReturnType<typeof setInterval> | null = null
  #missed = false

  /**
   * `safetyMs` (2.179.0): read again this often while visible even with no news, `NEWS_SAFETY_MS` by default; a hidden
   * page reads once when shown if the safety clock ran out meanwhile. `0` turns it off (a reader whose news is
   * already its own safety net, or a test).
   */
  constructor(
    private readonly read: () => void,
    private readonly wait: number = NEWS_COALESCE_MS,
    private readonly safetyMs: number = NEWS_SAFETY_MS,
  ) {}

  #arm(): void {
    if (this.#safety || this.safetyMs <= 0) return
    this.#safety = setInterval(() => this.#overdue(), this.safetyMs) // kehikot-polling: allow safety net — push is never the only way news arrives
    ;(this.#safety as { unref?: () => void }).unref?.()
  }

  #overdue(): void {
    if (!this.#visible) {
      this.#missed = true
      return
    }
    this.#read = this.#seen
    this.read()
  }

  saw(stamp: string, visible = true): void {
    if (this.#read === null) this.#read = stamp
    this.#seen = stamp
    const shown = visible && !this.#visible
    this.#visible = visible
    this.#arm()
    if (shown && this.#missed) {
      this.#missed = false
      this.#read = stamp
      this.read()
      return
    }
    if (!visible || stamp === this.#read || this.#timer) return
    this.#timer = setTimeout(() => {
      this.#timer = null
      if (!this.#visible || this.#seen === this.#read) return
      this.#read = this.#seen
      this.read()
    }, this.wait)
  }

  /** Forget what was read: the next stamp is taken as read again (a module that re-read everything, say on a project switch). */
  reset(): void {
    if (this.#timer) clearTimeout(this.#timer)
    this.#timer = null
    this.#read = null
  }

  stop(): void {
    if (this.#timer) clearTimeout(this.#timer)
    this.#timer = null
    if (this.#safety) clearInterval(this.#safety)
    this.#safety = null
  }
}
