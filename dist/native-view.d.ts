import { z } from './zod.js';
/**
 * 2.205.0. A native view: a web page drawn by the app itself (on macOS, Chromium off-screen, its frames composited
 * under the window's webview), shown in a part of the asking module's own frame, and driven by the module over the
 * DevTools protocol. The module's page leaves that part transparent; the app draws the page there and the host keeps
 * it in place while the canvas scrolls, and while a container moves, resizes or folds it shows a still picture of
 * the page instead. Anything drawn over that part, by the host or by the module, is drawn over the page as usual.
 *
 * A host that cannot (no desktop app, a platform without it, the app's runtime not there yet) answers `declined`
 * and the module goes on as it would without one. Design notes: docs/native-view.md.
 */
/** The most a side of a native view may be, in CSS pixels. */
export declare const NATIVE_SIDE_MOST = 16384;
/**
 * Where in the asking module's OWN frame the page goes, in that frame's CSS pixels from its top left. The host adds
 * where the frame is; a module never says, or learns, where it is on the canvas.
 */
export declare const nativeRect: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    width: z.ZodNumber;
    height: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    x: number;
    y: number;
    width: number;
    height: number;
}, {
    x: number;
    y: number;
    width: number;
    height: number;
}>;
export type NativeRect = z.infer<typeof nativeRect>;
/** A native view's name, given by the host in `view.native.open`'s answer. */
export declare const NATIVE_SURFACE_ID: RegExp;
/** What a native view may first show: an http(s) address, or nothing (`about:blank`). */
export declare const nativeUrl: z.ZodEffects<z.ZodString, string, string>;
/** Open a native view in the asking module's frame; answered with `nativeOpenResult`. */
export declare const nativeOpenParams: z.ZodObject<{
    url: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
    rect: z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
        width: number;
        height: number;
    }, {
        x: number;
        y: number;
        width: number;
        height: number;
    }>;
}, "strip", z.ZodTypeAny, {
    url: string;
    rect: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}, {
    rect: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    url?: string | undefined;
}>;
export type NativeOpenParams = z.infer<typeof nativeOpenParams>;
/**
 * `opened`: the page is there. `surface` names it in later calls, and `devtools` is the address of a DevTools
 * protocol WebSocket that drives that page and nothing else (on this machine only, with a token in it that stops
 * working when the view closes): navigate, read, type, click, as any DevTools client does. `declined`: there is no
 * native view here, now or for this module (`why` says which, in words a person reads); go on without one.
 */
export declare const NATIVE_OPEN_OUTCOMES: readonly ["opened", "declined"];
export type NativeOpenOutcome = (typeof NATIVE_OPEN_OUTCOMES)[number];
export declare const nativeOpenResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["opened", "declined"]>;
    surface: z.ZodOptional<z.ZodString>;
    devtools: z.ZodOptional<z.ZodString>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "opened";
    surface?: string | undefined;
    devtools?: string | undefined;
}, {
    outcome: "declined" | "opened";
    why?: string | undefined;
    surface?: string | undefined;
    devtools?: string | undefined;
}>, {
    why: string;
    outcome: "declined" | "opened";
    surface?: string | undefined;
    devtools?: string | undefined;
}, {
    outcome: "declined" | "opened";
    why?: string | undefined;
    surface?: string | undefined;
    devtools?: string | undefined;
}>;
export type NativeOpenResult = z.infer<typeof nativeOpenResult>;
/**
 * Move or resize a native view within the module's frame, or hide it while the module's own page covers that part
 * (`shown: false`); answered with `nativePlaceResult`. Where the frame itself goes is the host's business.
 */
export declare const nativePlaceParams: z.ZodObject<{
    surface: z.ZodString;
    rect: z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
        width: number;
        height: number;
    }, {
        x: number;
        y: number;
        width: number;
        height: number;
    }>;
    shown: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    shown: boolean;
    rect: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    surface: string;
}, {
    rect: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    surface: string;
    shown?: boolean | undefined;
}>;
export type NativePlaceParams = z.infer<typeof nativePlaceParams>;
/** `no-such-surface`: closed, by the module or by the host (the frame went away). Open another. */
export declare const NATIVE_PLACE_OUTCOMES: readonly ["placed", "no-such-surface"];
export type NativePlaceOutcome = (typeof NATIVE_PLACE_OUTCOMES)[number];
export declare const nativePlaceResult: z.ZodObject<{
    outcome: z.ZodEnum<["placed", "no-such-surface"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "placed" | "no-such-surface";
}, {
    outcome: "placed" | "no-such-surface";
    why?: string | undefined;
}>;
export type NativePlaceResult = z.infer<typeof nativePlaceResult>;
/** Close a native view; answered with `nativeCloseResult`. The host also closes a module's views when its frame goes. */
export declare const nativeCloseParams: z.ZodObject<{
    surface: z.ZodString;
}, "strip", z.ZodTypeAny, {
    surface: string;
}, {
    surface: string;
}>;
export type NativeCloseParams = z.infer<typeof nativeCloseParams>;
export declare const NATIVE_CLOSE_OUTCOMES: readonly ["closed", "no-such-surface"];
export type NativeCloseOutcome = (typeof NATIVE_CLOSE_OUTCOMES)[number];
export declare const nativeCloseResult: z.ZodObject<{
    outcome: z.ZodEnum<["closed", "no-such-surface"]>;
}, "strip", z.ZodTypeAny, {
    outcome: "closed" | "no-such-surface";
}, {
    outcome: "closed" | "no-such-surface";
}>;
export type NativeCloseResult = z.infer<typeof nativeCloseResult>;
