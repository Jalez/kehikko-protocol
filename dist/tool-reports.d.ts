import { z } from './zod.js';
/**
 * Where a session stood after the moment reported: `pre`, at least one tool call is running; `post`, none is known to be.
 * A program whose hooks say only that a call ended gives `post` alone, so `post` never proves that nothing is running.
 */
export declare const TOOL_PHASES: readonly ["pre", "post"];
export type ToolPhase = (typeof TOOL_PHASES)[number];
/** How often a module reports, at most, for all its sessions together, in ms. A host's quiet rule is in minutes. */
export declare const TOOL_REPORT_EVERY_MS = 60000;
/** One session's latest: the place token its module issued, when it was heard (ms since the epoch), and where it stood then. */
export declare const toolReportSchema: z.ZodObject<{
    token: z.ZodString;
    at: z.ZodNumber;
    phase: z.ZodEnum<["pre", "post"]>;
}, "strip", z.ZodTypeAny, {
    at: number;
    phase: "pre" | "post";
    token: string;
}, {
    at: number;
    phase: "pre" | "post";
    token: string;
}>;
export type ToolReport = z.infer<typeof toolReportSchema>;
/** `sessions.tools`' params: the latest of each session that made a call since the last report, each session once. */
export declare const sessionsToolsParams: z.ZodObject<{
    reports: z.ZodEffects<z.ZodArray<z.ZodObject<{
        token: z.ZodString;
        at: z.ZodNumber;
        phase: z.ZodEnum<["pre", "post"]>;
    }, "strip", z.ZodTypeAny, {
        at: number;
        phase: "pre" | "post";
        token: string;
    }, {
        at: number;
        phase: "pre" | "post";
        token: string;
    }>, "many">, {
        at: number;
        phase: "pre" | "post";
        token: string;
    }[], {
        at: number;
        phase: "pre" | "post";
        token: string;
    }[]>;
}, "strip", z.ZodTypeAny, {
    reports: {
        at: number;
        phase: "pre" | "post";
        token: string;
    }[];
}, {
    reports: {
        at: number;
        phase: "pre" | "post";
        token: string;
    }[];
}>;
export type SessionsToolsParams = z.infer<typeof sessionsToolsParams>;
/** Its answer. `unknown`: the tokens the host does not hold as this module's, so nothing was kept for them; the others were. */
export declare const sessionsToolsResult: z.ZodObject<{
    unknown: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    unknown: string[];
}, {
    unknown?: string[] | undefined;
}>;
export type SessionsToolsResult = z.infer<typeof sessionsToolsResult>;
/**
 * What a host keeps of a session after a report: the later of the two, and never a time after `now`, so a module whose
 * clock runs ahead cannot keep a session from ever being called stalled. Reports may arrive late or twice. Pure.
 */
export declare function laterToolReport<T extends Pick<ToolReport, 'at' | 'phase'>>(kept: T | null, said: T, now: number): T;
