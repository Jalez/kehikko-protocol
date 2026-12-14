import { z } from './zod.js';
/**
 * 2.117.0. A page a module made, shown in a window of its own OUTSIDE the canvas (`page.window`): only from the
 * module's page, only on the person's fresh press there, and the HOST asks the person EVERY time before
 * anything opens. The window is a separate program's, which knows no module and no host. Nothing here is for
 * an agent: it is not a server method, no header press reaches it, and no door of the host's does. Shapes,
 * and the pure reading both sides share. What a host owes, and what the window protects against and what it
 * does not: docs/page-window.md.
 */
/** How many bytes a page is, in UTF-8; `Infinity` past the most without counting on: no character takes less than one. */
export declare function pageBytes(html: string): number;
/** Whether a page is small enough to be asked for. */
export declare const pageWindowFits: (html: string) => boolean;
/**
 * `page.window`'s params. `title`: what the page is called, one line; what is not seen but is read is taken
 * out when it is read (`plainWords`), so what the person is shown is what is sent on. `html`: the whole page,
 * sent on byte for byte. There is nothing else to say: the module, its frame and the project are what the host
 * knows of who asked, and a key beside these two is left out.
 */
export declare const pageWindowParams: z.ZodObject<{
    title: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
    html: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    title: string;
    html: string;
}, {
    title: string;
    html: string;
}>;
export type PageWindowParams = z.infer<typeof pageWindowParams>;
/**
 * - `opened`: the person said Open, and the window is open.
 * - `declined`: the person said no, or the host did not ask them (no press, a question open already).
 * - `unavailable`: there is nothing here that can open one safely.
 * - `too-big`: the page is larger than `LIMITS.PAGE_WINDOW_HTML`.
 */
export declare const PAGE_WINDOW_OUTCOMES: readonly ["opened", "declined", "unavailable", "too-big"];
export type PageWindowOutcome = (typeof PAGE_WINDOW_OUTCOMES)[number];
/** The answer. `why`, in words for the person, whenever it is not `opened`. */
export declare const pageWindowResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["opened", "declined", "unavailable", "too-big"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "opened" | "unavailable" | "too-big";
}, {
    outcome: "declined" | "opened" | "unavailable" | "too-big";
    why?: string | undefined;
}>, {
    why: string;
    outcome: "declined" | "opened" | "unavailable" | "too-big";
}, {
    outcome: "declined" | "opened" | "unavailable" | "too-big";
    why?: string | undefined;
}>;
export type PageWindowResult = z.infer<typeof pageWindowResult>;
/** The words of a no. */
export declare const PAGE_WINDOW_SAYS: {
    readonly malformed: "Nothing was opened: it takes a page, and a title of one line and at most 80 characters.";
    readonly tooBig: `The page is larger than ${number} MB, so it was not opened.`;
    readonly noPress: "Nothing was opened: this takes a press in the module’s page, just before.";
    readonly asking: "Nothing was opened: you are being asked about another page.";
    readonly no: "It was not opened: you said no.";
    readonly unavailable: "Only the Kehikot app can open this in its own window.";
    readonly tooOld: "This Kehikot cannot open a page in its own window.";
    readonly unreadable: "Kehikot answered with something of another shape, so it is not known whether it was opened.";
    readonly unanswered: "There was no answer, so it is not known whether it was opened.";
};
/** A window declined, in words. */
export declare const pageWindowDeclined: (why: string) => PageWindowResult;
/** A window nothing here can open, in words. */
export declare const pageWindowUnavailable: (why?: string) => PageWindowResult;
/**
 * How the call reached the host. `pressed`: the person pressed in that page just now, read when the call
 * arrived. `asking`: a question of this kind is open already, whichever module's. `can`: this host can open
 * one now, with every one of the window's limits in place.
 */
export interface PageWindowFrom {
    pressed: boolean;
    asking: boolean;
    can: boolean;
}
export type PageWindowRead = {
    ok: true;
    title: string;
    html: string;
    bytes: number;
} | {
    ok: false;
    result: PageWindowResult;
};
/**
 * A call as a host reads it, before it asks the person anything: the press, the size, the shape, whether one
 * can be opened at all, and that no other question is open. What comes back is what is SHOWN and what is
 * OPENED, both: never the params themselves. Pure; never throws.
 */
export declare function readPageWindow(raw: unknown, from: PageWindowFrom): PageWindowRead;
/**
 * Whether this host answers `page.window` for this module, from the greeting (the client's `answers`, or
 * `readAnswers(hello)`). False for a host before 2.117.0, for one that did not grant it, for none, and before the
 * greeting: offer no press then, or offer what the module can do without it.
 */
export declare const pageWindowOffered: (answers: readonly string[] | null | undefined) => boolean;
/** The answer read by the module that asked: never throws, and one of another shape is `unavailable`. */
export declare function pageWindowSaid(data: unknown): PageWindowResult;
