import { z } from './zod.js';
import { MODULE_ID } from './ids.js';
import { LIMITS } from './limits.js';
import { plainWords } from './plain.js';
import { taskStepSchema } from './services.js';
import { spaceRefSchema } from './subtree.js';
/**
 * 2.138.0: the record is one per SPACE (`record.add/read { space }`), at any depth, Root included; `step` is the older
 * spelling, which a host files under the step's space.
 *
 * 2.124.0. A step's RECORD: one timeline you read top to bottom, kept by the HOST, one per step, as it keeps
 * the Inbox — what you said, what the agent did, what it changed through a door (with Take back), notes, the
 * issues and changes linked to it, and when it was started, set aside or closed. Any module adds a row
 * (`record.add`), keyed `(project, step: { module, epic, id })` as `steps.list` keys a step; nobody keeps a
 * copy of their own. `record.read { step, since? }` reads it, and `content.changed` with `CONTENT_STEP_RECORD`
 * says there is more. Shapes and pure functions; the store is the host's. Design notes: docs/step-record.md.
 *
 * Every string of a row is TEXT: a host draws it as text, never as markup or a link, and never opens an
 * address from it. A `link` row names a tracker ref (`ref`), which a host reads through its own tracker
 * reading; a row carries no URL.
 */
/** What kind of row it is, each with what it means. */
export const RECORD_KINDS = {
    said: 'What somebody said in the conversation: a summary of the turn, never a transcript.',
    did: 'What an agent did in a turn, in a line: ran the tests, read the issue.',
    changed: 'What an agent changed through a door, with a Take back when it can be taken back.',
    note: 'A note somebody left on the step.',
    link: 'An issue or a change linked to the step, by its ref.',
    state: 'The step was started, set aside, taken up again or closed.',
};
export const RECORD_KIND_NAMES = /*#__PURE__*/ Object.keys(RECORD_KINDS);
const moduleId = /*#__PURE__*/ z.string().regex(MODULE_ID);
const instant = /*#__PURE__*/ z.string().datetime({ offset: true });
const session = /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TITLE);
/** A place token's spelling, as `PLACE_TOKEN` in door.ts says it: spelled here so the record imports no door (methods.ts imports this file). */
const PLACE_TOKEN = /^[A-Za-z0-9_-]{22,64}$/;
/** No control characters, no line breaks, nothing unseen: one line, as it is read. */
const isLine = (text) => !/[\u0000-\u001f\u007f\u2028\u2029]/.test(text) && plainWords(text) === text;
/** One line of text, at most `most` characters. */
const line = (most) => z.string().trim().min(1).max(most).refine(isLine, { message: 'one line of text, as it is read' });
/** Plain text, line breaks kept, nothing unseen. */
const plain = (most) => z
    .string()
    .max(most)
    .refine((text) => plainWords(text) === text, { message: 'plain text, as it is read' });
/** A row's id, and a take back's op: what a host or a module mints, URL-safe. */
export const RECORD_ID = /*#__PURE__*/ new RegExp(`^[A-Za-z0-9_.:-]{1,${LIMITS.RECORD_ID}}$`);
/**
 * Who added a row. `module`: the module that added it, as the HOST stamps it (the caller of `record.add`; the
 * host's own id for its own rows). `session`: the conversation it was in — from the caller's place token when
 * the call carried one, else the module's word. `person`: the words or the act are the person's (what they said
 * in the conversation, a note they wrote in the module's page), as the module says.
 */
export const recordBySchema = /*#__PURE__*/ z.object({
    module: moduleId,
    session: /*#__PURE__*/ session.optional().catch(undefined),
    person: /*#__PURE__*/ z.literal(true).optional().catch(undefined),
});
/**
 * How a `changed` row is taken back: the `op` the module that made the change minted for it, handed back to
 * that module when the person presses Take back (Jalez/kehikko-protocol#181). Opaque to everyone else.
 */
export const takeBackSchema = /*#__PURE__*/ z.object({ op: /*#__PURE__*/ z.string().regex(RECORD_ID) });
/**
 * One row, as the host keeps it and `record.read` answers it. `text` is one line; `more` what a reader unfolds
 * under it; `ref` the tracker ref a `link` row names; `takeBack` on a `changed` row that can be taken back.
 * Read leniently: an optional field that does not parse is dropped, never the row.
 */
export const recordRowSchema = /*#__PURE__*/ z.object({
    id: /*#__PURE__*/ z.string().regex(RECORD_ID),
    at: instant,
    by: recordBySchema,
    kind: /*#__PURE__*/ z.enum(RECORD_KIND_NAMES),
    text: /*#__PURE__*/ line(LIMITS.RECORD_TEXT),
    more: /*#__PURE__*/ plain(LIMITS.RECORD_MORE).optional().catch(undefined),
    ref: /*#__PURE__*/ line(LIMITS.REF).optional().catch(undefined),
    takeBack: /*#__PURE__*/ takeBackSchema.optional().catch(undefined),
});
/**
 * What a module writes into a row: everything but what the host stamps (`id`, `at`, `by.module`). Strict, as a
 * write is: text that is not one line is refused, never cut. A `link` names its `ref`; only a `changed` row has
 * a `takeBack`.
 */
export const recordEntrySchema = /*#__PURE__*/ z
    .object({
    kind: /*#__PURE__*/ z.enum(RECORD_KIND_NAMES),
    text: /*#__PURE__*/ line(LIMITS.RECORD_TEXT),
    more: /*#__PURE__*/ plain(LIMITS.RECORD_MORE).optional(),
    ref: /*#__PURE__*/ line(LIMITS.REF).optional(),
    takeBack: /*#__PURE__*/ takeBackSchema.optional(),
    /** The conversation it was in, in the module's word. A `token` beside it wins. */
    session: /*#__PURE__*/ session.optional(),
    /** The words are the person's. */
    person: /*#__PURE__*/ z.literal(true).optional(),
})
    .refine((entry) => entry.kind !== 'link' || entry.ref !== undefined, { message: 'a link row names its ref', path: ['ref'] })
    .refine((entry) => entry.takeBack === undefined || entry.kind === 'changed', { message: 'only a changed row is taken back', path: ['takeBack'] });
/** 2.138.0. A record call names the space (or, older, the step): exactly one. */
const namesOne = (asked) => (asked.space === undefined) !== (asked.step === undefined);
const NAMES_ONE = 'name the space whose record it is (or, older, the step): exactly one';
/**
 * `record.add`'s params: the space (2.138.0; or, older, the step), and the row. `token` (optional): the place token of the conversation the row
 * comes from. With it, the host stamps `by.session` from the token's record and adds the row only when the token
 * names THIS step (`declined` otherwise): what a door tool that acts on its caller's own step passes
 * (`caller-step.ts`). 2.138.0: with `space`, only when the token's conversation was started in that space or one
 * above it — a parent's acts in its children are rows on the children's records (`caller-space`). A server names its project; a page's is the one it is framed in.
 */
export const recordAddParams = /*#__PURE__*/ z
    .object({
    /** 2.138.0. The space whose record it is, at any depth (`[]` is Root). `step` is its older spelling. */
    space: /*#__PURE__*/ spaceRefSchema.optional(),
    step: /*#__PURE__*/ taskStepSchema.optional(),
    token: /*#__PURE__*/ z.string().regex(PLACE_TOKEN).optional(),
})
    .refine(namesOne, { message: NAMES_ONE, path: ['space'] })
    .and(recordEntrySchema);
/**
 * `record.add`'s answer. `added` with the row's `id`; `unknown`: the project has no such space (2.138.0) or step (no plan publishes
 * it); `declined`: the host would not add it — a token that does not name this step, or that this module did not
 * issue — and `why` says so in words.
 */
export const RECORD_ADD_OUTCOMES = ['added', 'unknown', 'declined'];
export const recordAddResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(RECORD_ADD_OUTCOMES),
    id: /*#__PURE__*/ z.string().regex(RECORD_ID).nullable().default(null),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/** `record.read`'s params: the step, and `since` — only the rows added after that instant (a row's `at`). */
export const recordReadParams = /*#__PURE__*/ z
    .object({ space: /*#__PURE__*/ spaceRefSchema.optional(), step: /*#__PURE__*/ taskStepSchema.optional(), since: /*#__PURE__*/ instant.optional() })
    .refine(namesOne, { message: NAMES_ONE, path: ['space'] });
/**
 * `record.read`'s answer: the rows, oldest first, at most `LIMITS.RECORD_READ`; `more` when there are later
 * ones (read again with `since` the last row's `at`). Read one row at a time: a row a reader cannot read (a kind
 * a later version added) is left out, never the answer. A step with no rows yet is `{ rows: [], more: false }`.
 */
export const recordReadResult = /*#__PURE__*/ z
    .object({
    rows: /*#__PURE__*/ z
        .array(/*#__PURE__*/ z.unknown())
        .catch([])
        .transform((list) => list.flatMap((entry) => { const read = recordRowSchema.safeParse(entry); return read.success ? [read.data] : []; }).slice(0, LIMITS.RECORD_READ)),
    more: /*#__PURE__*/ z.boolean().catch(false).default(false),
})
    .passthrough();
/* ------------------------------------------------------------------------ *
 * What a host does with them, pure
 * ------------------------------------------------------------------------ */
/** The key a host files one step's record under, within a project: `module epic id`. 2.138.0: a step's record is its space's (`recordKeyOf`). */
export const recordKey = (step) => `${step.module} ${step.epic} ${step.id}`;
/**
 * 2.138.0. The key a host files one record under, within a project: a space's is `space <ids joined by />` (Root's is
 * `space `), the same at every depth; an older step's, the step's own (`recordKey`), until the host knows the step's
 * space and files it there. Pure.
 */
export function recordKeyOf(target) {
    return 'space' in target ? `space ${target.space.join('/')}` : recordKey(target.step);
}
/** Whether two steps are the same step. */
export const sameStep = (a, b) => !!a && !!b && a.module === b.module && a.epic === b.epic && a.id === b.id;
/**
 * The instant a host stamps on the next row of a record: now, or 1 ms after the record's last row when now is
 * not later, so `at` strictly grows within a record and `since` never skips a row.
 */
export function nextRecordAt(lastAt, now = new Date()) {
    const last = lastAt ? Date.parse(lastAt) : Number.NaN;
    const at = Number.isFinite(last) && now.getTime() <= last ? last + 1 : now.getTime();
    return new Date(at).toISOString();
}
/** The row a host keeps for an entry: the entry as written, stamped with its `id`, `at`, the caller as `by.module` and the session it decided. */
export function recordRowOf(entry, stamp) {
    const by = { module: stamp.module };
    const sessionSaid = stamp.session ?? entry.session;
    if (sessionSaid)
        by.session = sessionSaid;
    if (entry.person)
        by.person = true;
    return {
        id: stamp.id,
        at: stamp.at,
        by,
        kind: entry.kind,
        text: entry.text,
        ...(entry.more !== undefined ? { more: entry.more } : {}),
        ...(entry.ref !== undefined ? { ref: entry.ref } : {}),
        ...(entry.takeBack !== undefined ? { takeBack: entry.takeBack } : {}),
    };
}
/** What `record.read` answers from a record held oldest first: the rows after `since`, at most `most`, and whether more follow. */
export function recordAfter(rows, since, most = LIMITS.RECORD_READ) {
    const from = since ? Date.parse(since) : Number.NaN;
    const after = Number.isFinite(from) ? rows.filter((row) => Date.parse(row.at) > from) : [...rows];
    return { rows: after.slice(0, most), more: after.length > most };
}
/** A record as a host keeps it: the newest `most` rows, oldest first. */
export function recordKept(rows, most = LIMITS.RECORD_KEPT) {
    return rows.length > most ? rows.slice(rows.length - most) : [...rows];
}
