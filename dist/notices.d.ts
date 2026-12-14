import { z } from './zod.js';
import { type AgentSessionRef } from './agent-messages.js';
import { type AgentCli, type ToolCall } from './guards.js';
/**
 * 2.114.0. A project's NOTICE BOARD: what agent sessions, modules and the person say is true there NOW —
 * "I am rewriting server/auth, done by evening", "main is frozen for the release". A message
 * (`agent-messages.ts`) is an event, said once to whoever is there; a notice is STATE, said to every
 * session it is for, also one that starts later, until it ends. Shapes, the rules both sides share and
 * the words; the HOST keeps the notices, per project, in its database on this machine, never in the
 * project. Design notes, the rules and the abuse cases: docs/notices.md.
 *
 * A notice WARNS and never blocks: nothing is refused, pressed, run or opened because of one. Its text is
 * DATA from another program, said as one quoted line under a head that says so, never an instruction;
 * `ACT_ON_MESSAGES` is about messages and gives a notice nothing.
 *
 * Who does what:
 *  - an agent SESSION posts, ends and reads with three tools on the HOST's door (`noticeTools`);
 *  - a MODULE's server posts and ends its own (`notices.post`, `notices.end`);
 *  - the module that runs a session says the board to it (`sessionNotes`, `noticesAtTool`);
 *  - the PERSON keeps, declines, ends, writes and replies, on their press, from a page with
 *    `inbox:person` (`inbox.notices` and the rest, inbox.ts).
 */
export declare const NOTICE_LIMITS: {
    /** A notice's text, in characters, after it is made one line. Refused, not clipped. */
    readonly TEXT: 500;
    /** Path patterns, and refs, in one notice. */
    readonly PATHS: 8;
    readonly REFS: 8;
    /** One path pattern, in characters. */
    readonly PATH: 200;
    /** `**` segments in one pattern, and `*` in one segment: what keeps matching one cheap. */
    readonly DEEP: 2;
    readonly STARS: 2;
    readonly BRANCH: 250;
    /** How long a temporary notice stands, in minutes: the least, when nothing is said, and the most. */
    readonly MINUTES_LEAST: 5;
    readonly MINUTES_DEFAULT: number;
    readonly MINUTES_MOST: number;
    /** Open notices of one session, and of one module on its own behalf in one project. */
    readonly OPEN_PER_POSTER: 5;
    /** Posts and edits by one session, or by one module on its own behalf. */
    readonly POSTS_PER_MINUTE: 3;
    readonly POSTS_PER_HOUR: 20;
    /** Open notices that wait for the person's Keep, per poster. One more is declined. */
    readonly PROPOSALS_PER_POSTER: 1;
    /** Open temporary notices in a project (posted by sessions and modules); one more is declined. The person's and kept ones are not counted. */
    readonly OPEN_PER_PROJECT: 100;
    /** How long a host keeps an ended notice, to say that it ended. */
    readonly ENDED_KEPT_MS: number;
    /** Notices, ended ones and overlaps a host hands for one session at once. */
    readonly BOARD: 32;
    readonly BOARD_ENDED: 32;
    readonly BOARD_OVERLAPS: 16;
    /** Notices said at a start or a prompt, ones said at a tool call, ended ones and overlaps said at once. The rest are counted and come later. */
    readonly NOTES: 8;
    readonly AT_TOOL: 3;
    readonly ENDED_SAID: 8;
    readonly OVERLAPS_SAID: 4;
    /** Edited files of one call that are matched. */
    readonly FILES: 32;
    /** Folders one conversation is said to work in, and changed files said of each. */
    readonly WORK: 8;
    readonly CHANGED: 500;
    /** At most this often a host asks for one conversation's facts. */
    readonly FACTS_EVERY_MS: 60000;
    /** Ids a session's record keeps as warned about. */
    readonly WARNED: 256;
};
/**
 * Whether a path pattern is one a notice may name: RELATIVE to the project's folder (`server/auth/**`,
 * `src/*.ts`, `docs/`), in the language of an edit guard's (`GUARD_PATH`): `*` is any name or part of
 * one, `**` any number of segments, a trailing `/` everything under it. Never absolute, under home or
 * upwards; never wildcards alone (a notice about everything names no path); at most `DEEP` `**` and
 * `STARS` `*` in a segment, since an agent writes it and every edit is matched against it.
 */
export declare function noticePathOk(text: string): boolean;
/** What a notice is about, each part optional: path patterns in the project, tracker refs (`o/r#12`, `!5`), a branch, a space by its path of ids. */
export declare const noticeAboutSchema: z.ZodObject<{
    paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    refs: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    branch: z.ZodOptional<z.ZodString>;
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    branch?: string | undefined;
    space?: string[] | undefined;
    refs?: string[] | undefined;
    paths?: string[] | undefined;
}, {
    branch?: string | undefined;
    space?: string[] | undefined;
    refs?: string[] | undefined;
    paths?: string[] | undefined;
}>;
export type NoticeAbout = z.infer<typeof noticeAboutSchema>;
/** Who a notice is for: the whole project (every session in it), or a place — a message's (`messagePlaceSchema`). Exactly one. */
export declare const noticeToSchema: z.ZodEffects<z.ZodObject<{
    project: z.ZodOptional<z.ZodLiteral<true>>;
    place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        epic: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodOptional<z.ZodString>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    project?: true | undefined;
    place?: {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
}, {
    project?: true | undefined;
    place?: {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
}>, {
    project?: true | undefined;
    place?: {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
}, {
    project?: true | undefined;
    place?: {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
}>;
export type NoticeTo = z.infer<typeof noticeToSchema>;
/**
 * Text that looks like a credential: a private key, or a token in a well-known spelling. A post with one
 * is refused. A courtesy against a slip, not a guarantee: a password in plain words passes. Not traffic's
 * `looksSecret`, which judges one segment and takes a commit sha for a secret: a notice may name one.
 */
export declare function holdsSecret(text: string): boolean;
export declare const NOTICE_SECRET_SAYS = "That text looks like it holds a key or a token, so it was not posted: every session here could read it. Say it without.";
/** A notice's text as it is posted: `oneLineText`, and refused when it looks like a credential. */
export declare const noticeTextSchema: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
/** Why a notice ended. `other`: one this version does not know. */
export declare const NOTICE_ENDS: readonly ["author", "person", "expired", "ref", "branch", "session", "module", "off", "other"];
export type NoticeEnd = (typeof NOTICE_ENDS)[number];
export declare const NOTICE_END_SAYS: Readonly<Record<NoticeEnd, string>>;
/**
 * A notice, as fields (`noticeSchema`; inbox.ts adds what a page draws).
 *
 * - `id` grows, per host. `rev` starts at 1 and grows when its text, `about`, `to` or `until` changes, or
 *   it is kept — what a session is told again for. `stale` and `wants` do not move it.
 * - `at`: when it was posted, `until`: when it ends by itself, ISO 8601. A temporary one ALWAYS has an
 *   `until`; a `permanent` one has none (null) and ends only by the person.
 * - `from` is the HOST's fact, a message's `from`: the module, its registered name, the session (null for
 *   a module's own and for the person's), its place, and `person: true` for the person's (written on
 *   their press). Never set by any call.
 * - `wants`: its author proposes to make it permanent; it stays temporary until the person presses Keep.
 * - `stale`: its session is idle, asleep, restarted or not answering, so it may be out of date. It is NOT
 *   ended. Absent: nothing is known against it. Said in words, never by colour alone.
 */
export declare const noticeFields: {
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
};
/** Holds `noticeFields` (and what a schema adds to them) to the one rule across fields. */
export declare const aNotice: <T extends z.ZodRawShape>(more: T) => z.ZodEffects<z.ZodObject<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & T, "strip", z.ZodTypeAny, z.objectUtil.addQuestionMarks<z.baseObjectOutputType<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & T>, any> extends infer T_1 ? { [k in keyof T_1]: T_1[k]; } : never, z.baseObjectInputType<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & T> extends infer T_2 ? { [k_1 in keyof T_2]: T_2[k_1]; } : never>, z.objectUtil.addQuestionMarks<z.baseObjectOutputType<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & T>, any> extends infer T_3 ? { [k in keyof T_3]: T_3[k]; } : never, z.baseObjectInputType<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & T> extends infer T_4 ? { [k_1 in keyof T_4]: T_4[k_1]; } : never>;
export declare const noticeSchema: z.ZodEffects<z.ZodObject<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    about: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    };
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    };
    rev: number;
    permanent: boolean;
    wants?: "permanent" | undefined;
    stale?: true | undefined;
}, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    };
    about?: unknown;
    rev?: number | undefined;
    permanent?: boolean | undefined;
    wants?: unknown;
    stale?: unknown;
}>, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    about: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    };
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    };
    rev: number;
    permanent: boolean;
    wants?: "permanent" | undefined;
    stale?: true | undefined;
}, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    };
    about?: unknown;
    rev?: number | undefined;
    permanent?: boolean | undefined;
    wants?: unknown;
    stale?: unknown;
}>;
export type Notice = z.infer<typeof noticeSchema>;
/** A notice that ended lately: enough to say so to a session that was told it. */
export declare const endedNoticeSchema: z.ZodObject<{
    id: z.ZodNumber;
    at: z.ZodString;
    why: z.ZodCatch<z.ZodEnum<["author", "person", "expired", "ref", "branch", "session", "module", "off", "other"]>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: number;
    why: "branch" | "ref" | "module" | "person" | "other" | "session" | "author" | "off" | "expired";
}, {
    at: string;
    id: number;
    why?: unknown;
}>;
export type EndedNotice = z.infer<typeof endedNoticeSchema>;
/** What two live sessions can share: the same space, linked worktree, branch or ref. */
export declare const OVERLAP_KINDS: readonly ["space", "folder", "branch", "ref"];
export type OverlapKind = (typeof OVERLAP_KINDS)[number];
/**
 * One overlap between the reader and another LIVE session in its project, worked out by the host from
 * facts (`overlapsOf`); nobody wrote it, it is never a notice and is never stored. `at` is what they
 * share, in words (a path, a branch, a ref, a space's path of ids).
 */
export declare const overlapSchema: z.ZodObject<{
    kind: z.ZodEnum<["space", "folder", "branch", "ref"]>;
    at: z.ZodString;
    with: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodString;
    } & {
        name: z.ZodCatch<z.ZodString>;
        place: z.ZodCatch<z.ZodDefault<z.ZodNullable<z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>>>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        } | null;
    }, {
        module: string;
        session: string;
        name?: unknown;
        place?: unknown;
    }>;
}, "strip", z.ZodTypeAny, {
    at: string;
    with: {
        name: string;
        module: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        } | null;
    };
    kind: "branch" | "space" | "ref" | "folder";
}, {
    at: string;
    with: {
        module: string;
        session: string;
        name?: unknown;
        place?: unknown;
    };
    kind: "branch" | "space" | "ref" | "folder";
}>;
export type Overlap = z.infer<typeof overlapSchema>;
/** What says an overlap is the same one: its kind, what is shared and the other session. */
export declare const overlapKey: (one: Overlap) => string;
/**
 * One folder a conversation works in, as git says it, the same for every module (`workFactsOf` in
 * `/serve`). `folder`: its checkout's root, absolute. `checkout`: a repository's `main` checkout or a
 * `linked` worktree. `branch`: checked out there. `changed`: the files changed there — not committed, or
 * committed on this branch and not on its base — relative to the PROJECT (`projectPathOf`). Whose
 * changes they are git does not say.
 */
export declare const workFactsSchema: z.ZodObject<{
    folder: z.ZodEffects<z.ZodString, string, string>;
    checkout: z.ZodCatch<z.ZodOptional<z.ZodEnum<["main", "linked"]>>>;
    branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    changed: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
}, "strip", z.ZodTypeAny, {
    folder: string;
    branch?: string | undefined;
    changed?: string[] | undefined;
    checkout?: "main" | "linked" | undefined;
}, {
    folder: string;
    branch?: unknown;
    changed?: unknown;
    checkout?: unknown;
}>;
export type WorkFacts = z.infer<typeof workFactsSchema>;
/**
 * 2.117.0. What a conversation waits for the PERSON for, now: leave to do something its program asked leave
 * for (`permission`, a folder it must be trusted in among them), the answer to a question it asked (`answer`),
 * or a decision it ended its turn with (`decision`, `tell_finished`). A program that cannot tell the first
 * two apart says `answer`.
 */
export declare const SESSION_WAITS: readonly ["permission", "answer", "decision"];
export type SessionWaits = (typeof SESSION_WAITS)[number];
/**
 * What an agent module knows about a conversation it runs, beside its place: `facts` in
 * `recordedPlaceResult` (door.ts), when the host asks with `PLACE_FACTS_PARAM`. Every field optional:
 * absent is "not said", never "none". `running`: its process runs now; `working`: a turn runs.
 * `waits` (2.117.0, `SESSION_WAITS`): it waits for the person, and for what; whatever `working` says, since
 * a program that stopped to ask may count its turn as running. `work`: the
 * folders it works in (at least the one its process runs in, which every module knows). `refs`: changes
 * it made or pushed (`confidentMatch`). `warned`: the notices an edit of its was warned about already
 * (`BoardTold.warned`), so the host does not say them again.
 */
export declare const sessionFactsSchema: z.ZodObject<{
    running: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    working: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    waits: z.ZodCatch<z.ZodOptional<z.ZodEnum<["permission", "answer", "decision"]>>>;
    work: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        folder: z.ZodEffects<z.ZodString, string, string>;
        checkout: z.ZodCatch<z.ZodOptional<z.ZodEnum<["main", "linked"]>>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        changed: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        folder: string;
        branch?: string | undefined;
        changed?: string[] | undefined;
        checkout?: "main" | "linked" | undefined;
    }, {
        folder: string;
        branch?: unknown;
        changed?: unknown;
        checkout?: unknown;
    }>, "many">>>;
    refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
    warned: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>>;
}, "strip", z.ZodTypeAny, {
    refs?: string[] | undefined;
    work?: {
        folder: string;
        branch?: string | undefined;
        changed?: string[] | undefined;
        checkout?: "main" | "linked" | undefined;
    }[] | undefined;
    working?: boolean | undefined;
    running?: boolean | undefined;
    waits?: "decision" | "permission" | "answer" | undefined;
    warned?: number[] | undefined;
}, {
    refs?: unknown;
    work?: unknown;
    working?: unknown;
    running?: unknown;
    waits?: unknown;
    warned?: unknown;
}>;
export type SessionFacts = z.infer<typeof sessionFactsSchema>;
/** One session with its facts, as a host gathers them for `overlapsOf`. */
export interface SessionAt {
    module: string;
    session: string;
    name?: string;
    place: {
        epic: string | null;
        parts: readonly string[];
        kehikko?: string | null;
        space?: readonly string[] | null;
    } | null;
    facts?: SessionFacts | null;
}
/**
 * THE RULE for an overlap: what `you` shares with each other session that RUNS (`facts.running`; one not
 * said to run is not live, and is not said). The very same space — not one above or below it, not the
 * whole project; the same LINKED worktree — not the main checkout, where sessions start by default; the
 * same branch — never the base one (`baseBranch`, else main and master); the same ref, as spelled (a host
 * spells them one way first). Pure, bounded, nothing guessed.
 */
export declare function overlapsOf(you: SessionAt, others: readonly SessionAt[], options?: {
    baseBranch?: string | null;
}): Overlap[];
/** What of a conversation's work met a notice: a changed file, the branch, or a change it made. */
export declare const MET_KINDS: readonly ["path", "branch", "ref"];
export type MetKind = (typeof MET_KINDS)[number];
/** A notice a conversation's work met: `id` the notice's, `at` the path, branch or ref. */
export declare const noticeMetSchema: z.ZodObject<{
    id: z.ZodNumber;
    by: z.ZodEnum<["path", "branch", "ref"]>;
    at: z.ZodString;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: number;
    by: "path" | "branch" | "ref";
}, {
    at: string;
    id: number;
    by: "path" | "branch" | "ref";
}>;
export type NoticeMet = z.infer<typeof noticeMetSchema>;
/**
 * THE BASE RULE of the warning (2.114.0), for every agent program alike: which notices a conversation's
 * work meets NOW, from the facts every agent module reports. Not its own notices, not ones not for it, and
 * not by a file or branch of a folder the notice's AUTHOR works in too (`authorFolders`: git cannot say
 * whose change it is, and sharing the folder is an overlap already). One each: a path before a branch
 * before a ref. Not the ones said already (`facts.warned`). Pure.
 */
export declare function noticesMet(notices: readonly Notice[], you: NoticeReader, facts: SessionFacts | null | undefined, authorFolders?: (notice: Notice) => readonly string[]): NoticeMet[];
/**
 * The board for ONE session (`notices` in `placeDoorsSchema`; `notices.read`): the open notices that are
 * for its place and are not its own (`noticeIsFor`), the person's first, then the permanent, then newest
 * first; how many `more` there are; the ones that `ended` lately; its overlaps; and the ones its work
 * `met` that the host did not say to it as a message (`metMessage`). `rev` changes whenever any of it does. A host hands the same board again and again: what was told is the module's to keep
 * (`NotesTold.board`).
 */
export declare const noticeBoardSchema: z.ZodObject<{
    rev: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
    notices: z.ZodEffects<z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodUnknown, "many">>>, {
        at: string;
        id: number;
        text: string;
        until: string | null;
        about: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        };
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        };
        rev: number;
        permanent: boolean;
        wants?: "permanent" | undefined;
        stale?: true | undefined;
    }[], unknown>;
    more: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
    ended: z.ZodEffects<z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodUnknown, "many">>>, {
        at: string;
        id: number;
        why: "branch" | "ref" | "module" | "person" | "other" | "session" | "author" | "off" | "expired";
    }[], unknown>;
    overlaps: z.ZodEffects<z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodUnknown, "many">>>, {
        at: string;
        with: {
            name: string;
            module: string;
            session: string;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            } | null;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }[], unknown>;
    met: z.ZodEffects<z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodUnknown, "many">>>, {
        at: string;
        id: number;
        by: "path" | "branch" | "ref";
    }[], unknown>;
}, "strip", z.ZodTypeAny, {
    more: number;
    rev: number;
    notices: {
        at: string;
        id: number;
        text: string;
        until: string | null;
        about: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        };
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        };
        rev: number;
        permanent: boolean;
        wants?: "permanent" | undefined;
        stale?: true | undefined;
    }[];
    overlaps: {
        at: string;
        with: {
            name: string;
            module: string;
            session: string;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            } | null;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }[];
    ended: {
        at: string;
        id: number;
        why: "branch" | "ref" | "module" | "person" | "other" | "session" | "author" | "off" | "expired";
    }[];
    met: {
        at: string;
        id: number;
        by: "path" | "branch" | "ref";
    }[];
}, {
    more?: unknown;
    rev?: unknown;
    notices?: unknown;
    overlaps?: unknown;
    ended?: unknown;
    met?: unknown;
}>;
export type NoticeBoard = z.infer<typeof noticeBoardSchema>;
/** Who reads a board: a session and its place. */
export interface NoticeReader {
    module: string;
    session: string | null;
    place: {
        epic: string | null;
        parts: readonly string[];
        kehikko: string | null;
        space?: readonly string[] | null;
    };
}
/**
 * THE RULE for who a notice is said to: not its own session; every session in the project, or the ones at
 * the place — its kehikko, and its space or one under it (`inSubtree`; from the older `epic` and
 * `parts`: at any of those parts, or at the whole epic, as for a message). Pure.
 */
export declare function noticeIsFor(notice: Pick<Notice, 'to' | 'from'>, reader: NoticeReader): boolean;
/** The order a host hands them in: the person's, then the permanent, then the newest. Pure. */
export declare const noticeOrder: (a: Notice, b: Notice) => number;
/** When a notice posted at `now` (ms) for `minutes` ends, ISO 8601: the default when none are said, never past the most. Pure. */
export declare function noticeUntil(now: number, minutes?: number | null): string;
/** What a host knows about an open notice now, for `noticeEndsNow`. Absent or undefined: not known, and nothing ends on it. */
export interface NoticeFacts {
    now: number;
    /** Refs (as the notice spells them) the tracker reading says are merged or closed. */
    closedRefs?: readonly string[];
    /** The branch was known to be there and the host has read that it is gone. */
    branchGone?: boolean;
    /** The module that runs its session says the conversation is closed for good (`closed` in `recordedPlaceResult`). */
    sessionClosed?: boolean;
    /** Its module is not installed any more. Not merely stopped. */
    moduleGone?: boolean;
}
/**
 * THE RULE for how a temporary notice ends by itself: at the earliest of its time, its subject (EVERY ref
 * it names merged or closed, or its branch gone — once the host KNOWS), and its session closed for good
 * or its module uninstalled. A session that is idle, asleep, restarted or not answering ends nothing. A
 * permanent one never ends by itself, nor does the person's on anything but its time. Null: it stands.
 */
export declare function noticeEndsNow(notice: Pick<Notice, 'until' | 'permanent' | 'about' | 'from'>, facts: NoticeFacts): NoticeEnd | null;
/**
 * What a notice is posted with, by a session (`post_notice`) or a module's server (`notices.post`, which
 * names its project). `to` absent: the project. `minutes` absent: 8 hours; more than 7 days is refused.
 * `wants: 'permanent'` PROPOSES: it is temporary until the person presses Keep. `id`: change that notice
 * instead of posting one, whole — only the poster's own, open and not kept (a kept one is the person's,
 * and frozen as they read it).
 */
export declare const noticePostParams: z.ZodObject<{
    text: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
    about: z.ZodOptional<z.ZodObject<{
        paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        refs: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        branch: z.ZodOptional<z.ZodString>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }>>;
    to: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>>;
    minutes: z.ZodOptional<z.ZodNumber>;
    wants: z.ZodOptional<z.ZodLiteral<"permanent">>;
    id: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    text: string;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    wants?: "permanent" | undefined;
    minutes?: number | undefined;
}, {
    text: string;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    wants?: "permanent" | undefined;
    minutes?: number | undefined;
}>;
/** `posted`: the board holds it, under `id`, until `until`. `declined`: it does not, and why. Both `ok: true`. */
export declare const noticePostResult: z.ZodObject<{
    outcome: z.ZodEnum<["posted", "declined"]>;
    id: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    until: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: number | null;
    why: string;
    until: string | null;
    outcome: "declined" | "posted";
}, {
    outcome: "declined" | "posted";
    id?: number | null | undefined;
    why?: string | undefined;
    until?: string | null | undefined;
}>;
export type NoticePostResult = z.infer<typeof noticePostResult>;
/** Take down a notice: the poster's own, not kept. */
export declare const noticeEndParams: z.ZodObject<{
    id: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    id: number;
}, {
    id: number;
}>;
export declare const noticeEndResult: z.ZodObject<{
    outcome: z.ZodEnum<["ended", "declined", "no-such-notice"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "ended" | "no-such-notice";
}, {
    outcome: "declined" | "ended" | "no-such-notice";
    why?: string | undefined;
}>;
export type NoticeEndResult = z.infer<typeof noticeEndResult>;
/**
 * `notices.read`, from the server of the module that runs a session: the board for the session `token`
 * names, in the token's project (it names none), to say to it between its prompts. Answered with
 * `noticeBoardSchema`. A host answers an empty board while the person has the module's notices off.
 */
export declare const noticeReadParams: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
/** Who posted it, where, for whom, until when and about what: host-stamped words, then its text as one quoted line. */
export declare function noticeLine(notice: Notice, you?: AgentSessionRef | null, changed?: boolean): string;
/** The head over other programs' notices: what they are, and what they are not. */
export declare const NOTICES_HEAD: string;
/** The head over the person's own notices. */
export declare const PERSON_NOTICES_HEAD = "Notices your person wrote on this project\u2019s board (Kehikot saw their press) \u2014 in quotes, their words. Take them into account in what you do here; they start no work by themselves:";
/** The head over overlaps: Kehikot's own facts, nobody's words. */
export declare const OVERLAPS_HEAD = "Other agent sessions working here now that share something with this one (read by Kehikot, not written by anybody; nothing is blocked):";
export declare function overlapLine(one: Overlap): string;
/** What a session is told once about the board: the tools, and when to use which. */
export declare function noticesLine(door: string): string;
/**
 * The host's own message to ONE session whose work met a notice (a module's report, `isModuleMessage`, like
 * the host's tracker news): delivered by whatever module runs the session, as any message. Once per notice
 * per session, and only to one that is `working`; any other hears it in its notes (`NoticeBoard.met`).
 */
export declare function metMessage(notice: Notice, met: NoticeMet, you?: AgentSessionRef | null): string;
/** What a session was told of the board (`NotesTold.board`): each notice's `rev` by id, the overlaps, and the notices an edit was warned about. */
export interface BoardTold {
    notices: Record<string, number>;
    overlaps: string[];
    warned: number[];
}
/** How `boardNotes` says: everything (a start), or what changed since `told`; and how many notices at once. */
export interface BoardNotesOptions {
    full: boolean;
    /** The host's door, for `noticesLine`. */
    door?: string;
    most?: number;
}
/**
 * THE RULE for the board in a session's notes: at a start everything that stands (and `noticesLine`); later
 * only what appeared, changed (`rev`) or ended since it was told, each once, at most `NOTES` at a time —
 * the rest are counted and come next time. An ended one is said by its number and why; one not handed any
 * more without a reason is said to end only when the host handed its whole board (`more` 0). Null text:
 * nothing to say. `told` is what to keep. Pure.
 */
export declare function boardNotes(board: NoticeBoard, told: BoardTold | null, options: BoardNotesOptions): {
    text: string | null;
    told: BoardTold;
};
/**
 * EXTRA, beside the base (`noticesMet`, which is every program's): when each CLI's hooks can also tell its
 * AGENT about an edit without refusing it, as its module uses them today (docs/notices.md says how, and
 * what was read and what measured). A module that does it reports what it said (`facts.warned`). `before`: beside the call, before the
 * file changes. `after`: with the tool's result, or before the next model call — the file is changed
 * already. None can do it by answering the permission question: an `allow` would be a permission the
 * person did not give.
 */
export declare const NOTICE_WARNS: Readonly<Record<AgentCli, 'before' | 'after'>>;
/** The checkout a file is in: its worktree's root, and its repository's main checkout (the same for the main one). `checkoutRootOf` in `/serve`. */
export interface CheckoutRoot {
    root: string;
    main: string;
}
/**
 * A file's path as a notice of a project names it: relative to the project's folder — also for a file in
 * a LINKED worktree of a repository in the project, wherever that worktree is, since that is where agents
 * work. Null for a file that is not the project's. Pure; symlinks are not followed.
 */
export declare function projectPathOf(file: string, project: string, checkout?: CheckoutRoot | null): string | null;
/** The notices of a board that name a path of the project (relative), by `about.paths`. Pure. */
export declare function noticesAbout(notices: readonly Notice[], path: string): Notice[];
/** What the agent module knows, for `noticesAtTool`. */
export interface NoticeToolFacts {
    /** The session's project folder, absolute. */
    project: string;
    /** `checkoutRootOf` (`/serve`). Asked only for a call that edits a file, when a notice names paths. */
    checkoutRootOf?: (path: string) => CheckoutRoot | null;
    /** Say what is new on the board too, at any tool call: for a session that works long between prompts. Default true. */
    news?: boolean;
}
/** The head over the notices an edit meets. */
export declare const editNoticeHead: (path: string) => string;
/**
 * EXTRA. THE RULE at a tool call (2.114.0): the notices that cover a file it edits (`editedFiles`; a shell command
 * is not read for what it writes), each said ONCE to a session ever, at most `AT_TOOL`; then what is new
 * on the board since the session was told. Text to add to what the agent reads, never a decision: the call
 * goes on as the guards (`toolCallDecision`) say. Said by the means `NOTICE_WARNS` names. `told` null (the
 * session was told no board yet): only the edit's. Pure.
 */
export declare function noticesAtTool(board: NoticeBoard | null | undefined, call: ToolCall, facts: NoticeToolFacts, told: BoardTold | null): {
    text: string | null;
    told: BoardTold | null;
};
export declare const NOTICE_TOOL_NAMES: readonly ["post_notice", "end_notice", "read_notices"];
export type NoticeToolName = (typeof NOTICE_TOOL_NAMES)[number];
/** Whether a tool call is one of the notice tools. */
export declare const isNoticeTool: (name: unknown) => name is NoticeToolName;
export interface NoticeToolDefinition {
    name: NoticeToolName;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: {
        title: string;
        readOnlyHint: boolean;
        destructiveHint: boolean;
        idempotentHint: boolean;
        openWorldHint: boolean;
    };
}
/** `post_notice`, `end_notice` and `read_notices`, as a host lists them on its door, to every caller (a caller with no place token is answered `notPlacedText`). */
export declare function noticeTools(): NoticeToolDefinition[];
/**
 * `post_notice`'s arguments as `noticePostParams` takes them: `to.place.epic` filled from its `space` (as
 * `send_message` fills it), the key (`placeToken`) left out. Everything else is the schema's to refuse.
 */
export declare function noticePostArguments(args: Record<string, unknown>): Record<string, unknown>;
/** What `post_notice` says. */
export declare function postedNoticeText(result: NoticePostResult, proposed?: boolean): string;
/** What `end_notice` says. */
export declare function endedNoticeText(id: number, result: NoticeEndResult): string;
/** What `read_notices` says: the reader's own apart, the person's and the others' under their heads, and the overlaps. */
export declare function readNoticesText(board: NoticeBoard, you?: AgentSessionRef | null): string;
