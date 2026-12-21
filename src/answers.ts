import { z } from './zod.js'
import { LIMITS } from './limits.js'
import type { Method } from './methods.js'

/**
 * What a host says it answers, in two fields of the greeting (2.118.0). Every module released before
 * 2.118.0 reads `hello.answers` strictly: one name over 64, and it refuses the WHOLE greeting and never
 * draws. So the names `answers` may hold are frozen, and a method added after 2.117.0 is said in
 * `answersMore`, which those modules strip. Design notes: docs/wire.md.
 */

/** FROZEN: the methods of 2.117.0, all that `hello.answers` may ever hold. Add nothing, whatever its length. */
export const ANSWERS_METHODS = [
  'epics.list',
  'epic.get',
  'steps.list',
  'live.get',
  'stage.report',
  'events.emit',
  'view.goto',
  'view.fold',
  'view.expand',
  'page.window',
  'selection.set',
  'passage.set',
  'location.set',
  'address.open',
  'filters.set',
  'showing.set',
  'projects.pick',
  'state.set',
  'disposition.set',
  'tracker.get',
  'tracker.refresh',
  'tracker.columns',
  'tracker.image',
  'content.changed',
  'parts.set',
  'activity.set',
  'traffic.read',
  'traffic.note',
  'parts.get',
  'dispositions.get',
  'messages.send',
  'messages.read',
  'messages.mine',
  'messages.post',
  'messages.notify',
  'messages.tell',
  'messages.say',
  'projects.mine',
  'messages.notifySession',
  'services.find',
  'services.call',
  'sessions.placeOf',
  'tasks.report',
  'restart.release',
  'inbox.read',
  'inbox.log',
  'inbox.act',
  'inbox.answer',
  'inbox.open',
  'inbox.use',
  'inbox.adoption',
  'inbox.adopt',
  'inbox.adoptWith',
  'inbox.untrack',
  'inbox.undo',
  'inbox.notices',
  'inbox.noticeAct',
  'inbox.noticeWrite',
  'inbox.noticeReply',
  'inbox.noticeUse',
  'notices.post',
  'notices.end',
  'notices.read',
  'settings.open',
] as const satisfies readonly Method[]

/** Every method added since: a new one goes here, and at the END of `METHODS`. Said in `hello.answersMore`. */
export const ANSWERS_MORE_METHODS = [
  /* 2.119.0 */
  'steps.status',
  /* 2.124.0 */
  'record.add',
  'record.read',
  /* 2.127.0 */
  'checkouts.list',
  /* 2.132.0 */
  'spaces.tree',
  'spaces.links',
  'spaces.states',
  'spaces.link',
  'spaces.parent',
  /* 2.144.0 */
  'spaces.create',
  /* 2.158.0 */
  'spaces.sections',
  /* 2.159.0 */
  'spaces.describe',
  /* 2.161.0 */
  'spaces.runs',
  'spaces.unqueue',
  /* 2.163.0 */
  'messages.peek',
  /* 2.172.0 */
  'inbox.adoptMany',
  'inbox.untrackMany',
  /* 2.191.0 */
  'tracker.shots',
  'tracker.shotsOpen',
  'tracker.shot',
  /* 2.192.0 */
  'sessions.tools',
  'messages.withdraw',
  /* 2.205.0 */
  'view.native.open',
  'view.native.place',
  'view.native.close',
  /* 2.208.0 */
  'inbox.say',
  /* 2.211.0 */
  'tracker.merges',
  /* 2.213.0 */
  'objective.status',
  'objective.control',
] as const satisfies readonly Method[]

const inAnswers: ReadonlySet<string> = new Set<string>(ANSWERS_METHODS)

/** A method's name as a greeting may carry it. */
const isName = (name: unknown): name is string => typeof name === 'string' && name.length > 0 && name.length <= LIMITS.METHOD

/**
 * For a host: the greeting's two fields, from the methods it answers for this module. The same for every
 * module, whatever version it says it is. `answersMore` is left out when there is nothing in it. A name
 * no greeting may carry is left out, so what comes back never makes a greeting a module refuses.
 */
export function splitAnswers(methods: Iterable<string>): { answers: string[]; answersMore?: string[] } {
  const said = [...new Set(methods)].filter(isName)
  const answersMore = said.filter((name) => !inAnswers.has(name)).slice(0, LIMITS.ANSWERS_MORE)
  return { answers: said.filter((name) => inAnswers.has(name)), ...(answersMore.length ? { answersMore } : {}) }
}

/**
 * For a module: everything the greeting says the host answers, both fields as one list. `null` when it
 * does not say (`answers` absent): unknown, not none. `connect`, the store and `useHost` give this as
 * `answers`; a page that reads the greeting itself asks here.
 */
export function readAnswers(hello: { answers?: readonly string[] | undefined; answersMore?: readonly string[] | undefined }): readonly string[] | null {
  if (hello.answers === undefined) return null
  return [...new Set([...hello.answers, ...(hello.answersMore ?? [])])]
}

/**
 * `hello.answersMore` as it is read: it never costs the greeting. Not a list: absent. An entry that is no
 * name is dropped, and past `LIMITS.ANSWERS_MORE` the rest are left out.
 */
export const answersMoreSchema = z.unknown().transform((said): string[] | undefined =>
  Array.isArray(said) ? said.filter(isName).slice(0, LIMITS.ANSWERS_MORE) : undefined,
)
