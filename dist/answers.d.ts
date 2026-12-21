import { z } from './zod.js';
/**
 * What a host says it answers, in two fields of the greeting (2.118.0). Every module released before
 * 2.118.0 reads `hello.answers` strictly: one name over 64, and it refuses the WHOLE greeting and never
 * draws. So the names `answers` may hold are frozen, and a method added after 2.117.0 is said in
 * `answersMore`, which those modules strip. Design notes: docs/wire.md.
 */
/** FROZEN: the methods of 2.117.0, all that `hello.answers` may ever hold. Add nothing, whatever its length. */
export declare const ANSWERS_METHODS: readonly ["epics.list", "epic.get", "steps.list", "live.get", "stage.report", "events.emit", "view.goto", "view.fold", "view.expand", "page.window", "selection.set", "passage.set", "location.set", "address.open", "filters.set", "showing.set", "projects.pick", "state.set", "disposition.set", "tracker.get", "tracker.refresh", "tracker.columns", "tracker.image", "content.changed", "parts.set", "activity.set", "traffic.read", "traffic.note", "parts.get", "dispositions.get", "messages.send", "messages.read", "messages.mine", "messages.post", "messages.notify", "messages.tell", "messages.say", "projects.mine", "messages.notifySession", "services.find", "services.call", "sessions.placeOf", "tasks.report", "restart.release", "inbox.read", "inbox.log", "inbox.act", "inbox.answer", "inbox.open", "inbox.use", "inbox.adoption", "inbox.adopt", "inbox.adoptWith", "inbox.untrack", "inbox.undo", "inbox.notices", "inbox.noticeAct", "inbox.noticeWrite", "inbox.noticeReply", "inbox.noticeUse", "notices.post", "notices.end", "notices.read", "settings.open"];
/** Every method added since: a new one goes here, and at the END of `METHODS`. Said in `hello.answersMore`. */
export declare const ANSWERS_MORE_METHODS: readonly ["steps.status", "record.add", "record.read", "checkouts.list", "spaces.tree", "spaces.links", "spaces.states", "spaces.link", "spaces.parent", "spaces.create", "spaces.sections", "spaces.describe", "spaces.runs", "spaces.unqueue", "messages.peek", "inbox.adoptMany", "inbox.untrackMany", "tracker.shots", "tracker.shotsOpen", "tracker.shot", "sessions.tools", "messages.withdraw", "view.native.open", "view.native.place", "view.native.close", "inbox.say", "tracker.merges", "objective.status", "objective.control"];
/**
 * For a host: the greeting's two fields, from the methods it answers for this module. The same for every
 * module, whatever version it says it is. `answersMore` is left out when there is nothing in it. A name
 * no greeting may carry is left out, so what comes back never makes a greeting a module refuses.
 */
export declare function splitAnswers(methods: Iterable<string>): {
    answers: string[];
    answersMore?: string[];
};
/**
 * For a module: everything the greeting says the host answers, both fields as one list. `null` when it
 * does not say (`answers` absent): unknown, not none. `connect`, the store and `useHost` give this as
 * `answers`; a page that reads the greeting itself asks here.
 */
export declare function readAnswers(hello: {
    answers?: readonly string[] | undefined;
    answersMore?: readonly string[] | undefined;
}): readonly string[] | null;
/**
 * `hello.answersMore` as it is read: it never costs the greeting. Not a list: absent. An entry that is no
 * name is dropped, and past `LIMITS.ANSWERS_MORE` the rest are left out.
 */
export declare const answersMoreSchema: z.ZodEffects<z.ZodUnknown, string[] | undefined, unknown>;
