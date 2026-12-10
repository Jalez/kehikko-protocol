import { z } from 'zod';
/**
 * 2.161.0. Space runs: the runs that spaces started, at work and waiting, as the host's orchestration holds them, for a
 * module to draw (a "Space runs" section, a map's marks on queued and running spaces). The host keeps the runs, the
 * queues and the limits and is their one writer; a module reads them here and never polls. Design notes:
 * docs/space-map.md#space-runs-21610.
 *
 * - `spaces.runs` (`spaces:read`): a read, from a page or a server naming its project. `space` asks for one space and
 *   its whole subtree (`inSubtree`), `[]` or absent for Root, the whole project: the one rule at every depth.
 * - `spaces.unqueue` (`spaces:links`): the person's cancel of ONE waiting start. From a page only, on the person's
 *   fresh press (`SPACE_PRESSED_METHODS`, `spacePressRefusal`); never from a server, so never for an agent.
 *
 * The host announces a change of anything `spaces.runs` answers with `CONTENT_SPACES` in `context.content`: a start
 * queued, started, cancelled or refused, a run ending, a limit changed.
 */
/** The id of a run at work (the host's start) or of a waiting start (its place in a queue), as the host makes it and takes it back. */
export declare const SPACE_RUN_ID: RegExp;
/**
 * Who started a run or queued a start: the person (`module` null), or a space's conversation — the agent module it
 * runs in, its session, and the space it is the conversation of (`[]`: Root). `name`: the module's registered name as
 * the host stamps it, `''` for the person or when the host does not say.
 */
export declare const spaceRunBySchema: z.ZodObject<{
    module: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
    name: z.ZodDefault<z.ZodCatch<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    space: string[] | null;
    module: string | null;
    session: string | null;
}, {
    name?: unknown;
    space?: string[] | null | undefined;
    module?: string | null | undefined;
    session?: string | null | undefined;
}>;
export type SpaceRunBy = z.infer<typeof spaceRunBySchema>;
/**
 * One run at work: `id` (the host's start), the `space` it works in, its `title`, the agent `module` and `session` of
 * its conversation (null while it is still starting), `since` when it started, and `by` who started it.
 */
export declare const spaceRunSchema: z.ZodObject<{
    id: z.ZodString;
    space: z.ZodArray<z.ZodString, "many">;
    title: z.ZodCatch<z.ZodString>;
    module: z.ZodString;
    session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    since: z.ZodString;
    by: z.ZodDefault<z.ZodObject<{
        module: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
        name: z.ZodDefault<z.ZodCatch<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        space: string[] | null;
        module: string | null;
        session: string | null;
    }, {
        name?: unknown;
        space?: string[] | null | undefined;
        module?: string | null | undefined;
        session?: string | null | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    space: string[];
    by: {
        name: string;
        space: string[] | null;
        module: string | null;
        session: string | null;
    };
    title: string;
    module: string;
    session: string | null;
    since: string;
}, {
    id: string;
    space: string[];
    module: string;
    since: string;
    by?: {
        name?: unknown;
        space?: string[] | null | undefined;
        module?: string | null | undefined;
        session?: string | null | undefined;
    } | undefined;
    title?: unknown;
    session?: string | null | undefined;
}>;
export type SpaceRun = z.infer<typeof spaceRunSchema>;
/**
 * Which of the person's limits a start waits for (`ORCHESTRATOR_SETTINGS`): runs at work at once (`at-work`), starts
 * in an hour (`starts-an-hour`), or how deep a tree may start (`depth`).
 */
export declare const SPACE_RUN_LIMITS: readonly ["at-work", "starts-an-hour", "depth"];
export type SpaceRunLimit = (typeof SPACE_RUN_LIMITS)[number];
/** Why a start waits: the limit that is full, and how full — `count` of `of` (`3` of `3` at work). */
export declare const spaceRunWaitsSchema: z.ZodObject<{
    limit: z.ZodEnum<["at-work", "starts-an-hour", "depth"]>;
    count: z.ZodNumber;
    of: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    limit: "depth" | "at-work" | "starts-an-hour";
    count: number;
    of: number;
}, {
    limit: "depth" | "at-work" | "starts-an-hour";
    count: number;
    of: number;
}>;
export type SpaceRunWaits = z.infer<typeof spaceRunWaitsSchema>;
/**
 * One start waiting in a queue: `id` (what `spaces.unqueue` takes), the `space` it would work in, its `title`, `queue`
 * the space whose conversation's queue it waits in (`[]`: Root), `place` its place in that line (1 is next), `since`
 * when it was queued, `waits` why, and `by` who queued it.
 */
export declare const spaceWaitingSchema: z.ZodObject<{
    id: z.ZodString;
    space: z.ZodArray<z.ZodString, "many">;
    title: z.ZodCatch<z.ZodString>;
    queue: z.ZodArray<z.ZodString, "many">;
    place: z.ZodNumber;
    since: z.ZodString;
    waits: z.ZodObject<{
        limit: z.ZodEnum<["at-work", "starts-an-hour", "depth"]>;
        count: z.ZodNumber;
        of: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        limit: "depth" | "at-work" | "starts-an-hour";
        count: number;
        of: number;
    }, {
        limit: "depth" | "at-work" | "starts-an-hour";
        count: number;
        of: number;
    }>;
    by: z.ZodDefault<z.ZodObject<{
        module: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
        name: z.ZodDefault<z.ZodCatch<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        space: string[] | null;
        module: string | null;
        session: string | null;
    }, {
        name?: unknown;
        space?: string[] | null | undefined;
        module?: string | null | undefined;
        session?: string | null | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    space: string[];
    by: {
        name: string;
        space: string[] | null;
        module: string | null;
        session: string | null;
    };
    title: string;
    place: number;
    since: string;
    waits: {
        limit: "depth" | "at-work" | "starts-an-hour";
        count: number;
        of: number;
    };
    queue: string[];
}, {
    id: string;
    space: string[];
    place: number;
    since: string;
    waits: {
        limit: "depth" | "at-work" | "starts-an-hour";
        count: number;
        of: number;
    };
    queue: string[];
    by?: {
        name?: unknown;
        space?: string[] | null | undefined;
        module?: string | null | undefined;
        session?: string | null | undefined;
    } | undefined;
    title?: unknown;
}>;
export type SpaceWaiting = z.infer<typeof spaceWaitingSchema>;
/** The person's limits as they are in force (`ORCHESTRATOR_SETTINGS`), and how many starts a queue holds at most (`ORCHESTRATION.QUEUED`). */
export declare const spaceRunLimitsSchema: z.ZodObject<{
    atWork: z.ZodNumber;
    startsAnHour: z.ZodNumber;
    depth: z.ZodNumber;
    queued: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    depth: number;
    atWork: number;
    startsAnHour: number;
    queued: number;
}, {
    depth: number;
    atWork: number;
    startsAnHour: number;
    queued: number;
}>;
export type SpaceRunLimits = z.infer<typeof spaceRunLimitsSchema>;
/** `spaces.runs`: the runs of one space and its whole subtree; `[]` or absent is Root, the whole project. */
export declare const spacesRunsParams: z.ZodObject<{
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
}, {
    space?: string[] | undefined;
}>;
export type SpacesRunsParams = z.infer<typeof spacesRunsParams>;
/** The runs at work, oldest first; the starts waiting, by queue and place; and the limits in force. */
export declare const spacesRunsResult: z.ZodObject<{
    runs: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        space: z.ZodArray<z.ZodString, "many">;
        title: z.ZodCatch<z.ZodString>;
        module: z.ZodString;
        session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        since: z.ZodString;
        by: z.ZodDefault<z.ZodObject<{
            module: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
            name: z.ZodDefault<z.ZodCatch<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        }, {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        space: string[];
        by: {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        };
        title: string;
        module: string;
        session: string | null;
        since: string;
    }, {
        id: string;
        space: string[];
        module: string;
        since: string;
        by?: {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        } | undefined;
        title?: unknown;
        session?: string | null | undefined;
    }>, "many">;
    waiting: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        space: z.ZodArray<z.ZodString, "many">;
        title: z.ZodCatch<z.ZodString>;
        queue: z.ZodArray<z.ZodString, "many">;
        place: z.ZodNumber;
        since: z.ZodString;
        waits: z.ZodObject<{
            limit: z.ZodEnum<["at-work", "starts-an-hour", "depth"]>;
            count: z.ZodNumber;
            of: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        }, {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        }>;
        by: z.ZodDefault<z.ZodObject<{
            module: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
            name: z.ZodDefault<z.ZodCatch<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        }, {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        space: string[];
        by: {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        };
        title: string;
        place: number;
        since: string;
        waits: {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        };
        queue: string[];
    }, {
        id: string;
        space: string[];
        place: number;
        since: string;
        waits: {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        };
        queue: string[];
        by?: {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        } | undefined;
        title?: unknown;
    }>, "many">;
    limits: z.ZodObject<{
        atWork: z.ZodNumber;
        startsAnHour: z.ZodNumber;
        depth: z.ZodNumber;
        queued: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        depth: number;
        atWork: number;
        startsAnHour: number;
        queued: number;
    }, {
        depth: number;
        atWork: number;
        startsAnHour: number;
        queued: number;
    }>;
}, "strip", z.ZodTypeAny, {
    waiting: {
        id: string;
        space: string[];
        by: {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        };
        title: string;
        place: number;
        since: string;
        waits: {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        };
        queue: string[];
    }[];
    runs: {
        id: string;
        space: string[];
        by: {
            name: string;
            space: string[] | null;
            module: string | null;
            session: string | null;
        };
        title: string;
        module: string;
        session: string | null;
        since: string;
    }[];
    limits: {
        depth: number;
        atWork: number;
        startsAnHour: number;
        queued: number;
    };
}, {
    waiting: {
        id: string;
        space: string[];
        place: number;
        since: string;
        waits: {
            limit: "depth" | "at-work" | "starts-an-hour";
            count: number;
            of: number;
        };
        queue: string[];
        by?: {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        } | undefined;
        title?: unknown;
    }[];
    runs: {
        id: string;
        space: string[];
        module: string;
        since: string;
        by?: {
            name?: unknown;
            space?: string[] | null | undefined;
            module?: string | null | undefined;
            session?: string | null | undefined;
        } | undefined;
        title?: unknown;
        session?: string | null | undefined;
    }[];
    limits: {
        depth: number;
        atWork: number;
        startsAnHour: number;
        queued: number;
    };
}>;
export type SpacesRunsResult = z.infer<typeof spacesRunsResult>;
/** `spaces.unqueue`: the person's cancel of ONE waiting start, by the `id` `spaces.runs` gave it. A run at work is not a waiting start. */
export declare const spacesUnqueueParams: z.ZodObject<{
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
}, {
    id: string;
}>;
export type SpacesUnqueueParams = z.infer<typeof spacesUnqueueParams>;
/**
 * What came of it. `changed`: it no longer waits, and whoever queued it is told. `unchanged`: it was not waiting any
 * more (it started, or is gone). `declined`: the host would not, and `why` says why.
 */
export declare const spacesUnqueueResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
}>, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
}>;
export type SpacesUnqueueResult = z.infer<typeof spacesUnqueueResult>;
