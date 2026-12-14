import { z } from './zod.js';
import { type TaskStep } from './services.js';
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
export declare const RECORD_KINDS: {
    readonly said: "What somebody said in the conversation: a summary of the turn, never a transcript.";
    readonly did: "What an agent did in a turn, in a line: ran the tests, read the issue.";
    readonly changed: "What an agent changed through a door, with a Take back when it can be taken back.";
    readonly note: "A note somebody left on the step.";
    readonly link: "An issue or a change linked to the step, by its ref.";
    readonly state: "The step was started, set aside, taken up again or closed.";
};
export type RecordKind = keyof typeof RECORD_KINDS;
export declare const RECORD_KIND_NAMES: RecordKind[];
/** A row's id, and a take back's op: what a host or a module mints, URL-safe. */
export declare const RECORD_ID: RegExp;
/**
 * Who added a row. `module`: the module that added it, as the HOST stamps it (the caller of `record.add`; the
 * host's own id for its own rows). `session`: the conversation it was in — from the caller's place token when
 * the call carried one, else the module's word. `person`: the words or the act are the person's (what they said
 * in the conversation, a note they wrote in the module's page), as the module says.
 */
export declare const recordBySchema: z.ZodObject<{
    module: z.ZodString;
    session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    person: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
}, "strip", z.ZodTypeAny, {
    module: string;
    person?: true | undefined;
    session?: string | undefined;
}, {
    module: string;
    person?: unknown;
    session?: unknown;
}>;
export type RecordBy = z.infer<typeof recordBySchema>;
/**
 * How a `changed` row is taken back: the `op` the module that made the change minted for it, handed back to
 * that module when the person presses Take back (Jalez/kehikko-protocol#181). Opaque to everyone else.
 */
export declare const takeBackSchema: z.ZodObject<{
    op: z.ZodString;
}, "strip", z.ZodTypeAny, {
    op: string;
}, {
    op: string;
}>;
export type TakeBack = z.infer<typeof takeBackSchema>;
/**
 * One row, as the host keeps it and `record.read` answers it. `text` is one line; `more` what a reader unfolds
 * under it; `ref` the tracker ref a `link` row names; `takeBack` on a `changed` row that can be taken back.
 * Read leniently: an optional field that does not parse is dropped, never the row.
 */
export declare const recordRowSchema: z.ZodObject<{
    id: z.ZodString;
    at: z.ZodString;
    by: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        person: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        person?: true | undefined;
        session?: string | undefined;
    }, {
        module: string;
        person?: unknown;
        session?: unknown;
    }>;
    kind: z.ZodEnum<["link" | "note" | "state" | "said" | "changed" | "did", ...("link" | "note" | "state" | "said" | "changed" | "did")[]]>;
    text: z.ZodEffects<z.ZodString, string, string>;
    more: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    ref: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    takeBack: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        op: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        op: string;
    }, {
        op: string;
    }>>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: string;
    by: {
        module: string;
        person?: true | undefined;
        session?: string | undefined;
    };
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    at: string;
    id: string;
    by: {
        module: string;
        person?: unknown;
        session?: unknown;
    };
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: unknown;
    more?: unknown;
    takeBack?: unknown;
}>;
export type RecordRow = z.infer<typeof recordRowSchema>;
/**
 * What a module writes into a row: everything but what the host stamps (`id`, `at`, `by.module`). Strict, as a
 * write is: text that is not one line is refused, never cut. A `link` names its `ref`; only a `changed` row has
 * a `takeBack`.
 */
export declare const recordEntrySchema: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    kind: z.ZodEnum<["link" | "note" | "state" | "said" | "changed" | "did", ...("link" | "note" | "state" | "said" | "changed" | "did")[]]>;
    text: z.ZodEffects<z.ZodString, string, string>;
    more: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    ref: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    takeBack: z.ZodOptional<z.ZodObject<{
        op: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        op: string;
    }, {
        op: string;
    }>>;
    /** The conversation it was in, in the module's word. A `token` beside it wins. */
    session: z.ZodOptional<z.ZodString>;
    /** The words are the person's. */
    person: z.ZodOptional<z.ZodLiteral<true>>;
}, "strip", z.ZodTypeAny, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>;
export type RecordEntry = z.infer<typeof recordEntrySchema>;
/**
 * `record.add`'s params: the space (2.138.0; or, older, the step), and the row. `token` (optional): the place token of the conversation the row
 * comes from. With it, the host stamps `by.session` from the token's record and adds the row only when the token
 * names THIS step (`declined` otherwise): what a door tool that acts on its caller's own step passes
 * (`caller-step.ts`). 2.138.0: with `space`, only when the token's conversation was started in that space or one
 * above it — a parent's acts in its children are rows on the children's records (`caller-space`). A server names its project; a page's is the one it is framed in.
 */
export declare const recordAddParams: z.ZodIntersection<z.ZodEffects<z.ZodObject<{
    /** 2.138.0. The space whose record it is, at any depth (`[]` is Root). `step` is its older spelling. */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    step: z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>>;
    token: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    token?: string | undefined;
}, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    token?: string | undefined;
}>, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    token?: string | undefined;
}, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    token?: string | undefined;
}>, z.ZodEffects<z.ZodEffects<z.ZodObject<{
    kind: z.ZodEnum<["link" | "note" | "state" | "said" | "changed" | "did", ...("link" | "note" | "state" | "said" | "changed" | "did")[]]>;
    text: z.ZodEffects<z.ZodString, string, string>;
    more: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    ref: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    takeBack: z.ZodOptional<z.ZodObject<{
        op: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        op: string;
    }, {
        op: string;
    }>>;
    /** The conversation it was in, in the module's word. A `token` beside it wins. */
    session: z.ZodOptional<z.ZodString>;
    /** The words are the person's. */
    person: z.ZodOptional<z.ZodLiteral<true>>;
}, "strip", z.ZodTypeAny, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    kind: "link" | "note" | "state" | "said" | "changed" | "did";
    text: string;
    ref?: string | undefined;
    person?: true | undefined;
    session?: string | undefined;
    more?: string | undefined;
    takeBack?: {
        op: string;
    } | undefined;
}>>;
export type RecordAddParams = z.infer<typeof recordAddParams>;
/**
 * `record.add`'s answer. `added` with the row's `id`; `unknown`: the project has no such space (2.138.0) or step (no plan publishes
 * it); `declined`: the host would not add it — a token that does not name this step, or that this module did not
 * issue — and `why` says so in words.
 */
export declare const RECORD_ADD_OUTCOMES: readonly ["added", "unknown", "declined"];
export type RecordAddOutcome = (typeof RECORD_ADD_OUTCOMES)[number];
export declare const recordAddResult: z.ZodObject<{
    outcome: z.ZodEnum<["added", "unknown", "declined"]>;
    id: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string | null;
    why: string;
    outcome: "unknown" | "declined" | "added";
}, {
    outcome: "unknown" | "declined" | "added";
    id?: string | null | undefined;
    why?: string | undefined;
}>;
export type RecordAddResult = z.infer<typeof recordAddResult>;
/** `record.read`'s params: the step, and `since` — only the rows added after that instant (a row's `at`). */
export declare const recordReadParams: z.ZodEffects<z.ZodObject<{
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    step: z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>>;
    since: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    since?: string | undefined;
}, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    since?: string | undefined;
}>, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    since?: string | undefined;
}, {
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    since?: string | undefined;
}>;
export type RecordReadParams = z.infer<typeof recordReadParams>;
/**
 * `record.read`'s answer: the rows, oldest first, at most `LIMITS.RECORD_READ`; `more` when there are later
 * ones (read again with `since` the last row's `at`). Read one row at a time: a row a reader cannot read (a kind
 * a later version added) is left out, never the answer. A step with no rows yet is `{ rows: [], more: false }`.
 */
export declare const recordReadResult: z.ZodObject<{
    rows: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        id: string;
        by: {
            module: string;
            person?: true | undefined;
            session?: string | undefined;
        };
        kind: "link" | "note" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }[], unknown>;
    more: z.ZodDefault<z.ZodCatch<z.ZodBoolean>>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    rows: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        id: string;
        by: {
            module: string;
            person?: true | undefined;
            session?: string | undefined;
        };
        kind: "link" | "note" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }[], unknown>;
    more: z.ZodDefault<z.ZodCatch<z.ZodBoolean>>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    rows: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        id: string;
        by: {
            module: string;
            person?: true | undefined;
            session?: string | undefined;
        };
        kind: "link" | "note" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }[], unknown>;
    more: z.ZodDefault<z.ZodCatch<z.ZodBoolean>>;
}, z.ZodTypeAny, "passthrough">>;
export type RecordReadResult = z.infer<typeof recordReadResult>;
/** The key a host files one step's record under, within a project: `module epic id`. 2.138.0: a step's record is its space's (`recordKeyOf`). */
export declare const recordKey: (step: TaskStep) => string;
/**
 * 2.138.0. The key a host files one record under, within a project: a space's is `space <ids joined by />` (Root's is
 * `space `), the same at every depth; an older step's, the step's own (`recordKey`), until the host knows the step's
 * space and files it there. Pure.
 */
export declare function recordKeyOf(target: {
    space: readonly string[];
} | {
    step: TaskStep;
}): string;
/** Whether two steps are the same step. */
export declare const sameStep: (a: TaskStep | null | undefined, b: TaskStep | null | undefined) => boolean;
/**
 * The instant a host stamps on the next row of a record: now, or 1 ms after the record's last row when now is
 * not later, so `at` strictly grows within a record and `since` never skips a row.
 */
export declare function nextRecordAt(lastAt: string | null | undefined, now?: Date): string;
/** The row a host keeps for an entry: the entry as written, stamped with its `id`, `at`, the caller as `by.module` and the session it decided. */
export declare function recordRowOf(entry: RecordEntry, stamp: {
    id: string;
    at: string;
    module: string;
    session?: string | null;
}): RecordRow;
/** What `record.read` answers from a record held oldest first: the rows after `since`, at most `most`, and whether more follow. */
export declare function recordAfter(rows: readonly RecordRow[], since?: string | null, most?: number): RecordReadResult;
/** A record as a host keeps it: the newest `most` rows, oldest first. */
export declare function recordKept(rows: readonly RecordRow[], most?: number): RecordRow[];
